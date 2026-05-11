FROM eclipse-temurin:17-jre
WORKDIR /app
COPY target/notification-service-1.0.0-SNAPSHOT.jar app.jar
ENTRYPOINT ["java", "-Xms64m", "-Xmx224m", "-jar", "app.jar"]
