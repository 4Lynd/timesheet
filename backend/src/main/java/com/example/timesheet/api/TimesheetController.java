package com.example.timesheet.api;

import com.example.timesheet.persistence.Timesheet;
import com.example.timesheet.persistence.User;
import com.example.timesheet.persistence.UserRepository;
import com.example.timesheet.service.TimesheetService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/timesheets")
public class TimesheetController {

    private final TimesheetService timesheetService;
    private final UserRepository userRepository;

    @Autowired
    public TimesheetController(TimesheetService timesheetService, UserRepository userRepository) {
        this.timesheetService = timesheetService;
        this.userRepository = userRepository;
    }

    private Long currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        String email = auth.getName();
        return userRepository.findByEmail(email).map(User::getId).orElse(null);
    }

    @GetMapping
    public ResponseEntity<?> list(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(name = "date_from", required = false) String dateFrom,
            @RequestParam(name = "date_to", required = false) String dateTo,
            @RequestParam(name = "project_id", required = false) Long projectId,
            @RequestParam(name = "user_id", required = false) Long userId) {

        Long cuId = currentUserId();
        String cuRole = currentUserRole();
        if (cuId == null) return ResponseEntity.status(401).build();

        int p = (page != null) ? page : 0;
        int s = (size != null) ? size : 20;
        var pageable = PageRequest.of(p, s, Sort.by("workDate").descending());

        LocalDate df = (dateFrom != null) ? LocalDate.parse(dateFrom) : null;
        LocalDate dt = (dateTo != null) ? LocalDate.parse(dateTo) : null;

        try {
            Page<Timesheet> result = timesheetService.list(cuId, cuRole, projectId, df, dt, userId, pageable);
            List<Map<String, Object>> items = result.getContent().stream().map(this::toMap).toList();
            Map<String, Object> response = new HashMap<>();
            response.put("items", items);
            response.put("page", result.getNumber());
            response.put("size", result.getSize());
            response.put("totalItems", result.getTotalElements());
            response.put("totalPages", result.getTotalPages());
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", 400, "error", "Bad Request", "message", e.getMessage()
            ));
        }
    }

    private Map<String, Object> toMap(Timesheet ts) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", ts.getId());
        m.put("userId", ts.getUser().getId());
        m.put("userName", ts.getUser().getName());
        m.put("projectId", ts.getProject().getId());
        m.put("projectCode", ts.getProject().getCode());
        m.put("projectName", ts.getProject().getName());
        m.put("workDate", ts.getWorkDate().toString());
        m.put("activity", ts.getActivity());
        m.put("durationMinutes", ts.getDurationMinutes());
        m.put("notes", ts.getNotes());
        return m;
    }

    private String currentUserRole() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        return auth.getAuthorities().stream()
                .findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", ""))
                .orElse(null);
    }

    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody TimesheetRequest req) {
        Long cuId = currentUserId();
        String cuRole = currentUserRole();
        if (cuId == null) return ResponseEntity.status(401).build();

        try {
            Timesheet ts = timesheetService.create(cuId, null, req.getWorkDate(), req.getProjectId(),
                    req.getActivity(), req.getDurationMinutes(), req.getNotes());
            return ResponseEntity.status(201).body(toMap(ts));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", 400, "error", "Bad Request", "message", e.getMessage()
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", 400, "error", "Bad Request", "message", e.getMessage()
            ));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getDetail(@PathVariable Long id) {
        Long cuId = currentUserId();
        String cuRole = currentUserRole();
        if (cuId == null) return ResponseEntity.status(401).build();

        try {
            Timesheet ts = timesheetService.getDetail(id, cuId, cuRole);
            return ResponseEntity.ok(toMap(ts));
        } catch (RuntimeException e) {
            if ("Timesheet tidak ditemukan".equals(e.getMessage())) {
                return ResponseEntity.status(404).body(Map.of(
                        "status", 404, "error", "Not Found", "message", "Timesheet tidak ditemukan"
                ));
            }
            return ResponseEntity.status(403).body(Map.of(
                    "status", 403, "error", "Forbidden", "message", e.getMessage()
            ));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody TimesheetRequest req) {
        Long cuId = currentUserId();
        String cuRole = currentUserRole();
        if (cuId == null) return ResponseEntity.status(401).build();

        try {
            Timesheet ts = timesheetService.update(id, cuId, cuRole, req.getWorkDate(), req.getProjectId(),
                    req.getActivity(), req.getDurationMinutes(), req.getNotes());
            return ResponseEntity.ok(toMap(ts));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", 400, "error", "Bad Request", "message", e.getMessage()
            ));
        } catch (RuntimeException e) {
            if ("Timesheet tidak ditemukan".equals(e.getMessage())) {
                return ResponseEntity.status(404).body(Map.of(
                        "status", 404, "error", "Not Found", "message", "Timesheet tidak ditemukan"
                ));
            }
            return ResponseEntity.status(403).body(Map.of(
                    "status", 403, "error", "Forbidden", "message", e.getMessage()
            ));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        Long cuId = currentUserId();
        String cuRole = currentUserRole();
        if (cuId == null) return ResponseEntity.status(401).build();

        try {
            timesheetService.delete(id, cuId, cuRole);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            if ("Timesheet tidak ditemukan".equals(e.getMessage())) {
                return ResponseEntity.status(404).body(Map.of(
                        "status", 404, "error", "Not Found", "message", "Timesheet tidak ditemukan"
                ));
            }
            return ResponseEntity.status(403).body(Map.of(
                    "status", 403, "error", "Forbidden", "message", e.getMessage()
            ));
        }
    }
}