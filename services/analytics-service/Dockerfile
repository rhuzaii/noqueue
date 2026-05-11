FROM eclipse-temurin:17-jre
WORKDIR /app
COPY target/analytics-service-1.0.0-SNAPSHOT.jar app.jar
ENTRYPOINT ["java", "-Xms64m", "-Xmx192m", "-jar", "app.jar"]
