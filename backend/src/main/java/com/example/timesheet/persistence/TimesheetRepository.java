package com.example.timesheet.persistence;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TimesheetRepository extends JpaRepository<Timesheet, Long>, JpaSpecificationExecutor<Timesheet> {

    Optional<Timesheet> findById(Long id);

    Page<Timesheet> findByUserId(Long userId, Pageable pageable);

    Page<Timesheet> findAllBy(Pageable pageable);

    List<Timesheet> findByUserIdAndWorkDateBetween(Long userId, LocalDate dateFrom, LocalDate dateTo);

    List<Timesheet> findByWorkDateBetween(LocalDate dateFrom, LocalDate dateTo);

    Page<Timesheet> findByProjectId(Long projectId, Pageable pageable);

    Page<Timesheet> findByUserIdAndProjectId(Long userId, Long projectId, Pageable pageable);
}