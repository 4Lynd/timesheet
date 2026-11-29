package com.example.timesheet.api;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

public class TimesheetRequest {

    @NotNull(message = "Tanggal kerja harus diisi")
    private LocalDate workDate;

    @NotNull(message = "Project harus dipilih")
    private Long projectId;

    @NotBlank(message = "Aktivitas harus diisi")
    private String activity;

    @JsonDeserialize(using = DurationMinutesDeserializer.class)
    @NotNull(message = "Durasi harus diisi")
    @Positive(message = "Durasi harus bilangan bulat positif")
    private Integer durationMinutes;

    private String notes;

    public TimesheetRequest() {}

    public TimesheetRequest(LocalDate workDate, Long projectId, String activity,
                            Integer durationMinutes, String notes) {
        this.workDate = workDate;
        this.projectId = projectId;
        this.activity = activity;
        this.durationMinutes = durationMinutes;
        this.notes = notes;
    }

    public LocalDate getWorkDate() { return workDate; }
    public void setWorkDate(LocalDate workDate) { this.workDate = workDate; }

    public Long getProjectId() { return projectId; }
    public void setProjectId(Long projectId) { this.projectId = projectId; }

    public String getActivity() { return activity; }
    public void setActivity(String activity) { this.activity = activity; }

    public Integer getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(Integer durationMinutes) { this.durationMinutes = durationMinutes; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}