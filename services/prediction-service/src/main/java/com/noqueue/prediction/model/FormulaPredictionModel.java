package com.noqueue.prediction.model;

import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalDateTime;

@Component
public class FormulaPredictionModel implements PredictionModel {

    @Override
    public int predict(int position, int activeStaff, int avgServiceMinutes) {
        int staff = Math.max(1, activeStaff);
        double base = Math.ceil((double) position / staff) * avgServiceMinutes;

        LocalDateTime now = LocalDateTime.now();
        int hour = now.getHour();
        DayOfWeek day = now.getDayOfWeek();

        double busyFactor = getBusyFactor(hour);

        if (day == DayOfWeek.SATURDAY || day == DayOfWeek.SUNDAY) {
            busyFactor *= 1.15;
        }

        return (int) (base * busyFactor);
    }

    private double getBusyFactor(int hour) {
        if (hour >= 8 && hour < 10) {
            return 1.30;
        } else if (hour >= 12 && hour < 14) {
            return 1.20;
        } else if (hour >= 17 && hour < 19) {
            return 1.35;
        } else if (hour >= 22 || hour < 8) {
            return 0.80;
        } else {
            return 1.0;
        }
    }
}
