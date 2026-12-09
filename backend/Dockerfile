# Stage 1: Build Spring Boot fat JAR with Maven & JDK 21
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -DskipTests package

# Stage 2: Minimal non-root JRE 21 runtime for Render 512MB free tier
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S agritrack && adduser -S agritrack -G agritrack
COPY --from=build /app/target/*.jar app.jar
RUN chown agritrack:agritrack app.jar

USER agritrack
EXPOSE 8080

ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:+UseSerialGC"
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -Dserver.port=${PORT:-8080} -jar app.jar"]
