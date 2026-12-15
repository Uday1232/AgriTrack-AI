package com.agritrack.news;

import java.io.StringReader;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import org.xml.sax.InputSource;

/**
 * Fetches and parses multi-source Indian agricultural RSS feeds with strict XXE protection.
 */
@Component
public class PibRssClient {

    private static final Logger log = LoggerFactory.getLogger(PibRssClient.class);
    private static final String DEFAULT_BROWSER_USER_AGENT =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

    private final RestClient restClient;
    private final List<String> feedUrls;

    public PibRssClient(
            RestClient.Builder builder,
            @Value("${app.news.feed-urls:https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3}") String feedUrlsRaw,
            @Value("${app.news.connect-timeout-ms:10000}") int connectTimeoutMs,
            @Value("${app.news.read-timeout-ms:10000}") int readTimeoutMs
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofMillis(connectTimeoutMs));
        requestFactory.setReadTimeout(Duration.ofMillis(readTimeoutMs));
        this.restClient = builder.clone().requestFactory(requestFactory).build();
        this.feedUrls = Arrays.stream(feedUrlsRaw.split(","))
                .map(String::trim)
                .filter(url -> !url.isBlank())
                .toList();
    }

    public FeedFetchResult fetchAllFeeds() {
        List<ParsedRssItem> aggregated = new ArrayList<>();
        boolean anyFeedSucceeded = false;

        for (String feedUrl : feedUrls) {
            try {
                String xml = fetchFeedXml(feedUrl);
                if (xml == null || xml.isBlank()) {
                    continue;
                }
                String sourceName = resolveSourceName(feedUrl);
                boolean marathiFeed = isMarathiFeed(feedUrl);
                List<ParsedRssItem> items = parseRssXml(xml, sourceName, marathiFeed);
                anyFeedSucceeded = true;
                aggregated.addAll(items);
            } catch (Exception ex) {
                log.warn("Agri-news feed fetch skipped for {} ({})", feedUrl, ex.getMessage());
            }
        }

        return new FeedFetchResult(aggregated, anyFeedSucceeded);
    }

    public List<ParsedRssItem> fetchPibRssItems() {
        return fetchAllFeeds().items();
    }

    public String fetchFeedXml(String feedUrl) {
        return restClient.get()
                .uri(feedUrl)
                .header(HttpHeaders.USER_AGENT, DEFAULT_BROWSER_USER_AGENT)
                .header(HttpHeaders.ACCEPT, "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8")
                .retrieve()
                .body(String.class);
    }

    public List<ParsedRssItem> parseRssXml(String xml) {
        return parseRssXml(xml, "PIB Agriculture", false);
    }

    public List<ParsedRssItem> parseRssXml(String xml, String sourceName, boolean marathiFeed) {
        try {
            DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();
            dbf.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            dbf.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            dbf.setFeature("http://xml.org/sax/features/external-general-entities", false);
            dbf.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
            dbf.setXIncludeAware(false);
            dbf.setExpandEntityReferences(false);

            Document doc = dbf.newDocumentBuilder().parse(new InputSource(new StringReader(xml)));
            NodeList items = doc.getElementsByTagName("item");
            List<ParsedRssItem> parsed = new ArrayList<>();

            int limit = Math.min(items.getLength(), 20);
            for (int i = 0; i < limit; i++) {
                if (!(items.item(i) instanceof Element el)) {
                    continue;
                }
                String rawTitle = stripTagsSingleLine(childText(el, "title"));
                String link = stripTagsSingleLine(childText(el, "link"));
                String encodedRaw = childText(el, "content:encoded");
                String descriptionRaw = childText(el, "description");
                String chosenBodyRaw = cleanBodyWithParagraphs(encodedRaw).length() >= cleanBodyWithParagraphs(descriptionRaw).length()
                        ? encodedRaw
                        : descriptionRaw;
                String fullContent = cleanBodyWithParagraphs(chosenBodyRaw);
                String pubDateRaw = stripTagsSingleLine(childText(el, "pubDate"));

                if (rawTitle.isBlank() || link.isBlank()) {
                    continue;
                }

                String effectiveContent = fullContent.isBlank() ? rawTitle : fullContent;
                String previewSummary = summarizeForPreview(effectiveContent, 220);
                int readTimeMinutes = estimateReadTimeMinutes(effectiveContent);
                String combinedForClassification = rawTitle + " " + previewSummary + " " + effectiveContent;
                AgriNewsCategory category = classifyCategory(combinedForClassification);
                AgriNewsTargetRole targetRole = classifyTargetRole(combinedForClassification);
                Instant publishedAt = parsePubDate(pubDateRaw);

                String titleEn = truncate(rawTitle, 300);
                String titleMr = marathiFeed ? titleEn : null;
                String summaryMr = marathiFeed ? previewSummary : null;
                String contentMr = marathiFeed ? effectiveContent : null;

                parsed.add(new ParsedRssItem(
                        titleEn,
                        titleMr,
                        previewSummary,
                        summaryMr,
                        effectiveContent,
                        contentMr,
                        readTimeMinutes,
                        sourceName,
                        truncate(link, 500),
                        category,
                        targetRole,
                        publishedAt
                ));
            }
            return parsed;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to parse RSS XML safely: " + ex.getMessage(), ex);
        }
    }

    private String resolveSourceName(String feedUrl) {
        String lower = feedUrl.toLowerCase(Locale.ROOT);
        if (lower.contains("marathi.krishijagran.com")) {
            return "Krishi Jagran Marathi";
        }
        if (lower.contains("krishijagran.com")) {
            return "Krishi Jagran";
        }
        if (lower.contains("regid=1") || lower.contains("reg=1")) {
            return "PIB Regional Agriculture";
        }
        return "PIB Agriculture";
    }

    private boolean isMarathiFeed(String feedUrl) {
        return feedUrl.toLowerCase(Locale.ROOT).contains("marathi.krishijagran.com");
    }

    private String childText(Element parent, String tagName) {
        NodeList nodes = parent.getElementsByTagName(tagName);
        if (nodes.getLength() == 0 || nodes.item(0) == null) {
            return "";
        }
        String text = nodes.item(0).getTextContent();
        return text == null ? "" : text;
    }

    private String stripTagsSingleLine(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        return unescapeEntities(raw.replaceAll("<[^>]*>", " "))
                .replaceAll("\\s+", " ")
                .trim();
    }

    private String cleanBodyWithParagraphs(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String withBreaks = raw
                .replaceAll("(?i)<br\\s*/?>", "\n")
                .replaceAll("(?i)</(p|div|li|h1|h2|h3|h4|blockquote|tr)>", "\n\n")
                .replaceAll("<[^>]*>", " ");

        String unescaped = unescapeEntities(withBreaks);
        String[] rawParagraphs = unescaped.split("\\R+");
        List<String> paragraphs = new ArrayList<>();
        for (String line : rawParagraphs) {
            String normalized = line.replaceAll("[ \\t\\x0B\\f]+", " ").trim();
            if (!normalized.isBlank()) {
                paragraphs.add(normalized);
            }
        }
        return String.join("\n\n", paragraphs);
    }

    private String unescapeEntities(String text) {
        return text
                .replace("&nbsp;", " ")
                .replace("&#160;", " ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"")
                .replace("&#39;", "'")
                .replace("&apos;", "'")
                .replace("&rsquo;", "'")
                .replace("&lsquo;", "'")
                .replace("&rdquo;", "\"")
                .replace("&ldquo;", "\"")
                .replace("&ndash;", "-")
                .replace("&mdash;", "—");
    }

    private String summarizeForPreview(String content, int maxChars) {
        String singleLine = content.replaceAll("\\s+", " ").trim();
        if (singleLine.length() <= maxChars) {
            return singleLine;
        }
        int cut = singleLine.lastIndexOf(' ', maxChars - 3);
        int end = cut > maxChars / 2 ? cut : maxChars - 3;
        return singleLine.substring(0, end).trim() + "...";
    }

    static int estimateReadTimeMinutes(String text) {
        if (text == null || text.isBlank()) {
            return 1;
        }
        int wordCount = text.trim().split("\\s+").length;
        return Math.max(1, wordCount / 180);
    }

    private String truncate(String value, int maxLen) {
        return value.length() <= maxLen ? value : value.substring(0, maxLen - 3) + "...";
    }

    private Instant parsePubDate(String pubDateRaw) {
        if (pubDateRaw == null || pubDateRaw.isBlank()) {
            return Instant.now();
        }
        try {
            return ZonedDateTime.parse(pubDateRaw, DateTimeFormatter.RFC_1123_DATE_TIME).toInstant();
        } catch (Exception ex) {
            return Instant.now();
        }
    }

    private AgriNewsCategory classifyCategory(String combinedText) {
        String lower = combinedText.toLowerCase(Locale.ROOT);
        if (lower.contains("msp") || lower.contains("scheme") || lower.contains("pm-kisan")
                || lower.contains("subsidy") || lower.contains("insurance") || lower.contains("policy")) {
            return AgriNewsCategory.POLICY_MSP;
        }
        if (lower.contains("export") || lower.contains("mandi") || lower.contains("market")
                || lower.contains("price") || lower.contains("enam") || lower.contains("procurement")) {
            return AgriNewsCategory.MARKET_TRADE;
        }
        if (lower.contains("rain") || lower.contains("monsoon") || lower.contains("weather")
                || lower.contains("heatwave") || lower.contains("cyclone")) {
            return AgriNewsCategory.WEATHER_BULLETIN;
        }
        return AgriNewsCategory.AGRONOMY_PEST;
    }

    private AgriNewsTargetRole classifyTargetRole(String combinedText) {
        String lower = combinedText.toLowerCase(Locale.ROOT);
        if (lower.contains("trader") || lower.contains("export") || lower.contains("cold chain")) {
            return AgriNewsTargetRole.BUYER;
        }
        if (lower.contains("farmer") || lower.contains("kharif") || lower.contains("rabi") || lower.contains("crop")) {
            return AgriNewsTargetRole.FARMER;
        }
        return AgriNewsTargetRole.ALL;
    }

    public record FeedFetchResult(List<ParsedRssItem> items, boolean anyFeedSucceeded) {
    }

    public record ParsedRssItem(
            String titleEn,
            String titleMr,
            String summaryEn,
            String summaryMr,
            String contentEn,
            String contentMr,
            int readTimeMinutes,
            String sourceName,
            String externalUrl,
            AgriNewsCategory category,
            AgriNewsTargetRole targetRole,
            Instant publishedAt
    ) {
        public ParsedRssItem(
                String titleEn,
                String summaryEn,
                String externalUrl,
                AgriNewsCategory category,
                AgriNewsTargetRole targetRole,
                Instant publishedAt
        ) {
            this(
                    titleEn,
                    null,
                    summaryEn,
                    null,
                    summaryEn,
                    null,
                    1,
                    "PIB Agriculture",
                    externalUrl,
                    category,
                    targetRole,
                    publishedAt
            );
        }
    }
}
