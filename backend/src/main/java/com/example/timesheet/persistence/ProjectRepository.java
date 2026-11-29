package com.example.timesheet.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByActiveTrue();
    boolean existsByCode(String code);
}