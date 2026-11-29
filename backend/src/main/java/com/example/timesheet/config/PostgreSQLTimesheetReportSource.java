package com.example.timesheet.config;

import com.example.timesheet.persistence.Timesheet;
import com.example.timesheet.persistence.User;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

public class PostgreSQLTimesheetReportSource implements TimesheetReportSource {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public List<Object[]> getReportRows(LocalDate dateFrom, LocalDate dateTo, Long projectId, Long userId) {
        StringBuilder jpql = new StringBuilder(
                "SELECT t.user.id, t.user.name, t.project.id, t.project.code, t.project.name, ");
        jpql.append("COUNT(t.id), SUM(t.durationMinutes) ");
        jpql.append("FROM Timesheet t ");
        jpql.append("WHERE 1=1 ");

        if (dateFrom != null) {
            jpql.append("AND t.workDate >= :dateFrom ");
        }
        if (dateTo != null) {
            jpql.append("AND t.workDate <= :dateTo ");
        }
        if (projectId != null) {
            jpql.append("AND t.project.id = :projectId ");
        }
        if (userId != null) {
            jpql.append("AND t.user.id = :userId ");
        }

        jpql.append("GROUP BY t.user.id, t.user.name, t.project.id, t.project.code, t.project.name");

        Query query = entityManager.createQuery(jpql.toString());
        if (dateFrom != null) {
            query.setParameter("dateFrom", dateFrom);
        }
        if (dateTo != null) {
            query.setParameter("dateTo", dateTo);
        }
        if (projectId != null) {
            query.setParameter("projectId", projectId);
        }
        if (userId != null) {
            query.setParameter("userId", userId);
        }

        return query.getResultList();
    }

    @Override
    public int[] getGrandTotals(LocalDate dateFrom, LocalDate dateTo, Long projectId, Long userId) {
        StringBuilder jpql = new StringBuilder(
                "SELECT SUM(t.durationMinutes), COUNT(t.id) ");
        jpql.append("FROM Timesheet t ");
        jpql.append("WHERE 1=1 ");

        if (dateFrom != null) {
            jpql.append("AND t.workDate >= :dateFrom ");
        }
        if (dateTo != null) {
            jpql.append("AND t.workDate <= :dateTo ");
        }
        if (projectId != null) {
            jpql.append("AND t.project.id = :projectId ");
        }
        if (userId != null) {
            jpql.append("AND t.user.id = :userId ");
        }

        Query query = entityManager.createQuery(jpql.toString());
        if (dateFrom != null) {
            query.setParameter("dateFrom", dateFrom);
        }
        if (dateTo != null) {
            query.setParameter("dateTo", dateTo);
        }
        if (projectId != null) {
            query.setParameter("projectId", projectId);
        }
        if (userId != null) {
            query.setParameter("userId", userId);
        }

        Object[] result = (Object[]) query.getSingleResult();
        int totalMinutes = result[0] == null ? 0 : ((Number) result[0]).intValue();
        int entryCount = ((Number) result[1]).intValue();

        return new int[]{totalMinutes, entryCount};
    }
}