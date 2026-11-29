package com.example.timesheet.service;

import com.example.timesheet.persistence.Project;
import com.example.timesheet.persistence.ProjectRepository;
import com.example.timesheet.persistence.Timesheet;
import com.example.timesheet.persistence.TimesheetRepository;
import com.example.timesheet.persistence.User;
import com.example.timesheet.persistence.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class TimesheetService {

    private final TimesheetRepository timesheetRepository;
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;

    @Autowired
    public TimesheetService(TimesheetRepository timesheetRepository,
                            UserRepository userRepository,
                            ProjectRepository projectRepository) {
        this.timesheetRepository = timesheetRepository;
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
    }

    public Page<Timesheet> list(Long currentUserId, String currentUserRole,
                                Long projectId, LocalDate dateFrom, LocalDate dateTo,
                                Long userIdFilter, Pageable pageable) {
        boolean isAdmin = "ADMIN".equals(currentUserRole);

        if (dateFrom != null && dateTo != null && dateFrom.isAfter(dateTo)) {
            throw new IllegalArgumentException("Tanggal awal tidak boleh melewati tanggal akhir");
        }

        if (!isAdmin && userIdFilter != null) {
            throw new AccessDeniedException("User tidak boleh men-filter berdasarkan user lain");
        }

        Long effectiveUserId = isAdmin ? userIdFilter : currentUserId;
        Specification<Timesheet> specification = (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (effectiveUserId != null) {
                predicates.add(criteriaBuilder.equal(root.get("user").get("id"), effectiveUserId));
            }
            if (projectId != null) {
                predicates.add(criteriaBuilder.equal(root.get("project").get("id"), projectId));
            }
            if (dateFrom != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("workDate"), dateFrom));
            }
            if (dateTo != null) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("workDate"), dateTo));
            }
            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
        return timesheetRepository.findAll(specification, pageable);
    }

    public Timesheet getDetail(Long id, Long currentUserId, String currentUserRole) {
        Timesheet timesheet = timesheetRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Timesheet tidak ditemukan"));
        boolean isAdmin = "ADMIN".equals(currentUserRole);
        if (!isAdmin && !timesheet.getUser().getId().equals(currentUserId)) {
            throw new RuntimeException("Anda hanya dapat mengakses timesheet milik sendiri");
        }
        return timesheet;
    }

    @Transactional
    public Timesheet create(Long currentUserId, String currentUserName,
                            LocalDate workDate, Long projectId, String activity,
                            Integer durationMinutes, String notes) {
        validateTimesheetInput(activity, durationMinutes);
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project tidak ditemukan"));
        if (!project.isActive()) {
            throw new IllegalArgumentException("Project tidak tersedia atau tidak aktif");
        }
        User user = userRepository.findById(currentUserId)
                .orElseThrow(() -> new RuntimeException("User tidak ditemukan"));

        Timesheet ts = new Timesheet(user, project, workDate, activity, durationMinutes, notes);
        return timesheetRepository.save(ts);
    }

    private void validateTimesheetInput(String activity, Integer durationMinutes) {
        if (activity == null || activity.isBlank()) {
            throw new IllegalArgumentException("Aktivitas harus diisi");
        }
        if (durationMinutes == null) {
            throw new IllegalArgumentException("Durasi harus diisi");
        }
        if (durationMinutes <= 0) {
            throw new IllegalArgumentException("Durasi harus bilangan bulat positif");
        }
    }

    @Transactional
    public Timesheet update(Long id, Long currentUserId, String currentUserRole,
                            LocalDate workDate, Long projectId, String activity,
                            Integer durationMinutes, String notes) {
        Timesheet timesheet = timesheetRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Timesheet tidak ditemukan"));
        // Only owner may update; admin also gets 403 on another user's entry
        if (!timesheet.getUser().getId().equals(currentUserId)) {
            throw new RuntimeException("Anda hanya dapat mengubah timesheet milik sendiri");
        }

        validateTimesheetInput(activity, durationMinutes);
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project tidak ditemukan"));
        if (!project.isActive()) {
            throw new IllegalArgumentException("Project tidak tersedia atau tidak aktif");
        }

        timesheet.setWorkDate(workDate);
        timesheet.setProject(project);
        timesheet.setActivity(activity);
        timesheet.setDurationMinutes(durationMinutes);
        timesheet.setNotes(notes);
        return timesheetRepository.save(timesheet);
    }

    @Transactional
    public void delete(Long id, Long currentUserId, String currentUserRole) {
        Timesheet timesheet = timesheetRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Timesheet tidak ditemukan"));
        if (!timesheet.getUser().getId().equals(currentUserId)) {
            throw new RuntimeException("Anda hanya dapat menghapus timesheet milik sendiri");
        }
        timesheetRepository.delete(timesheet);
    }
}