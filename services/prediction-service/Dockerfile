FROM eclipse-temurin:17-jre
WORKDIR /app
COPY target/prediction-service-1.0.0-SNAPSHOT.jar app.jar
ENTRYPOINT ["java", "-Xms48m", "-Xmx160m", "-jar", "app.jar"]
