package com.agritrack.news;

import java.io.StringReader;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import org.xml.sax.InputSource;

/**
 * Fetches and parses official PIB Agriculture RSS releases with strict XXE protection.
 */
@Component
public class PibRssClient {

    private final RestClient restClient;
    private final String rssUrl;

    public PibRssClient(
            RestClient.Builder builder,
            @Value("${app.news.rss-url:https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Reg=3}") String rssUrl,
            @Value("${app.news.connect-timeout-ms:5000}") int connectTimeoutMs,
            @Value("${app.news.read-timeout-ms:10000}") int readTimeoutMs
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofMillis(connectTimeoutMs));
        requestFactory.setReadTimeout(Duration.ofMillis(readTimeoutMs));
        this.restClient = builder.clone().requestFactory(requestFactory).build();
        this.rssUrl = rssUrl;
    }

    public List<ParsedRssItem> fetchPibRssItems() {
        String xml = restClient.get()
                .uri(rssUrl)
                .retrieve()
                .body(String.class);

        if (xml == null || xml.isBlank()) {
            return List.of();
        }
        return parseRssXml(xml);
    }

    public List<ParsedRssItem> parseRssXml(String xml) {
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

            int limit = Math.min(items.getLength(), 25);
            for (int i = 0; i < limit; i++) {
                if (!(items.item(i) instanceof Element el)) {
                    continue;
                }
                String title = cleanText(childText(el, "title"));
                String link = cleanText(childText(el, "link"));
                String description = cleanText(childText(el, "description"));
                String pubDateRaw = cleanText(childText(el, "pubDate"));

                if (title.isBlank() || link.isBlank()) {
                    continue;
                }
                String summary = description.isBlank() ? title : truncate(description, 600);
                AgriNewsCategory category = classifyCategory(title + " " + summary);
                AgriNewsTargetRole targetRole = classifyTargetRole(title + " " + summary);
                Instant publishedAt = parsePubDate(pubDateRaw);

                parsed.add(new ParsedRssItem(
                        truncate(title, 300),
                        summary,
                        truncate(link, 500),
                        category,
                        targetRole,
                        publishedAt
                ));
            }
            return parsed;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to parse PIB RSS XML safely: " + ex.getMessage(), ex);
        }
    }

    private String childText(Element parent, String tagName) {
        NodeList nodes = parent.getElementsByTagName(tagName);
        if (nodes.getLength() == 0 || nodes.item(0) == null) {
            return "";
        }
        String text = nodes.item(0).getTextContent();
        return text == null ? "" : text;
    }

    private String cleanText(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        return raw.replaceAll("<[^>]*>", " ")
                .replaceAll("\\s+", " ")
                .trim();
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

    public record ParsedRssItem(
            String titleEn,
            String summaryEn,
            String externalUrl,
            AgriNewsCategory category,
            AgriNewsTargetRole targetRole,
            Instant publishedAt
    ) {
    }
}
