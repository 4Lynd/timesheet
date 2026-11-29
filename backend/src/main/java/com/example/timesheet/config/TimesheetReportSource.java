package com.example.timesheet.config;

import com.example.timesheet.persistence.Timesheet;
import com.example.timesheet.persistence.User;
import java.time.LocalDate;
import java.util.List;

public interface TimesheetReportSource {

    /**
     * Get report data using a single SQL/JPQL query with GROUP BY.
     * Returns rows grouped by (userId, projectId) with entry count and total minutes.
     *
     * @param dateFrom inclusive start date (YYYY-MM-DD)
     * @param dateTo inclusive end date (YYYY-MM-DD)
     * @param projectId optional project filter
     * @param userId optional user filter (Admin only; USER supplying this gets 403)
     * @return list of report rows with entry count and total minutes
     */
    List<Object[]> getReportRows(LocalDate dateFrom, LocalDate dateTo, Long projectId, Long userId);

    /**
     * Get total sum and count from the same underlying query logic.
     * This should be consistent with the rows returned by getReportRows.
     *
     * @param dateFrom inclusive start date (YYYY-MM-DD)
     * @param dateTo inclusive end date (YYYY-MM-DD)
     * @param projectId optional project filter
     * @param userId optional user filter (Admin only; USER supplying this gets 403)
     * @return array [grandTotalMinutes, grandEntryCount]
     */
    int[] getGrandTotals(LocalDate dateFrom, LocalDate dateTo, Long projectId, Long userId);
}