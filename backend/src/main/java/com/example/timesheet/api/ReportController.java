package com.example.timesheet.api;

import com.example.timesheet.service.ReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import com.example.timesheet.persistence.User;
import com.example.timesheet.persistence.UserRepository;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/reports/timesheets")
public class ReportController {

    private final ReportService reportService;
    private final UserRepository userRepository;

    @Autowired
    public ReportController(ReportService reportService, UserRepository userRepository) {
        this.reportService = reportService;
        this.userRepository = userRepository;
    }

    private Long currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        String email = auth.getName();
        return userRepository.findByEmail(email).map(User::getId).orElse(null);
    }

    private String currentUserRole() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        return auth.getAuthorities().stream()
                .findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", ""))
                .orElse(null);
    }

    @GetMapping
    public ResponseEntity<?> getReport(
            @RequestParam(name = "user_id", required = false) Long userId,
            @RequestParam(name = "date_from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(name = "date_to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo,
            @RequestParam(name = "project_id", required = false) Long projectId) {

        Long cuId = currentUserId();
        String cuRole = currentUserRole();
        if (cuId == null) return ResponseEntity.status(401).build();

        try {
            ReportService.ReportData data = reportService.getReport(cuId, cuRole, userId, dateFrom, dateTo, projectId);

            var rows = data.rows.stream().map(r -> {
                Map<String, Object> m = new HashMap<>();
                m.put("userId", r.userId);
                m.put("userName", r.userName);
                m.put("projectId", r.projectId);
                m.put("projectCode", r.projectCode);
                m.put("projectName", r.projectName);
                m.put("entryCount", r.entryCount);
                m.put("totalMinutes", r.totalMinutes);
                m.put("totalFormatted", formatDuration(r.totalMinutes));
                return m;
            }).toList();

            Map<String, Object> response = new HashMap<>();
            response.put("rows", rows);
            response.put("grandTotalMinutes", data.grandTotalMinutes);
            response.put("grandTotalFormatted", formatDuration(data.grandTotalMinutes));
            response.put("grandEntryCount", data.grandEntryCount);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", 400, "error", "Bad Request", "message", e.getMessage()
            ));
        }
    }

    private String formatDuration(int totalMinutes) {
        int hours = totalMinutes / 60;
        int mins = totalMinutes % 60;
        if (hours == 0) return mins + " menit";
        if (mins == 0) return hours + " jam 0 menit";
        return hours + " jam " + mins + " menit";
    }
}