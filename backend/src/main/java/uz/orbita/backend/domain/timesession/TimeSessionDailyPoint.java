package uz.orbita.backend.domain.timesession;

import java.time.LocalDate;

public record TimeSessionDailyPoint(LocalDate date, long seconds) {}
