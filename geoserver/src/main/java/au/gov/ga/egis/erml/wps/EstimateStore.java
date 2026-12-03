package au.gov.ga.egis.erml.wps;

import java.io.File;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Properties;

/**
 * Mineral occurrences, their er:child links and their dated commodity estimates, read once from the
 * GeoPackage and kept until the file changes. The same values the ERML 3.0 features carry: an estimate
 * is er:OreMeasureObservation, a measure its er:Resource / er:Reserve, a point one er:CommodityMeasure.
 */
final class EstimateStore {

    /** An occurrence, keyed (like the web client) by its published identifier. */
    record Occurrence(String identifier, String name, String parentHref, List<String> children) {}

    /** Quantity as published: value and unit code (either may be null). */
    record Qty(Double value, String uom) {
        boolean finite() {
            return value != null && Double.isFinite(value);
        }
    }

    /** One commodity in one measure of one dated estimate. */
    record Point(String occurrenceId, String kind, String category, String method, String commodity,
                 String date, long time, Qty amount, Qty grade, Qty ore) {}

    final Map<String, Occurrence> occurrences;
    /** estimate points by occurrence identifier */
    final Map<String, List<Point>> points;

    private EstimateStore(Map<String, Occurrence> occurrences, Map<String, List<Point>> points) {
        this.occurrences = occurrences;
        this.points = points;
    }

    private static EstimateStore cached;
    private static String cachedKey;

    /** The store for a GeoPackage, reloaded when its path, size or modification time changes. */
    static synchronized EstimateStore forGeoPackage(File gpkg) throws SQLException {
        String key = gpkg.getAbsolutePath() + '|' + gpkg.length() + '|' + gpkg.lastModified();
        if (!key.equals(cachedKey)) {
            cached = load(gpkg);
            cachedKey = key;
        }
        return cached;
    }

    private static EstimateStore load(File gpkg) throws SQLException {
        try {
            Class.forName("org.sqlite.JDBC");
        } catch (ClassNotFoundException e) {
            throw new SQLException("SQLite JDBC driver not on the classpath", e);
        }
        Properties props = new Properties();
        props.setProperty("open_mode", "1"); // SQLITE_OPEN_READONLY
        try (Connection db = DriverManager.getConnection("jdbc:sqlite:" + gpkg.getAbsolutePath(), props);
             Statement st = db.createStatement()) {
            Map<String, String> identifierById = new HashMap<>();
            Map<String, Occurrence> occurrences = new HashMap<>();
            try (ResultSet rs = st.executeQuery("SELECT id, identifier, name, parent_href FROM mineral_occurrence")) {
                while (rs.next()) {
                    String identifier = rs.getString(2);
                    identifierById.put(rs.getString(1), identifier);
                    occurrences.put(identifier, new Occurrence(identifier, rs.getString(3), rs.getString(4), new ArrayList<>()));
                }
            }
            try (ResultSet rs = st.executeQuery("SELECT parent_id, child_identifier FROM mo_child")) {
                while (rs.next()) {
                    Occurrence parent = occurrences.get(identifierById.get(rs.getString(1)));
                    if (parent != null && rs.getString(2) != null) parent.children().add(rs.getString(2));
                }
            }
            Map<String, List<Point>> points = new HashMap<>();
            String sql = """
                SELECT o.mineral_occurrence_id, o.observation_date,
                       COALESCE(o.classification_method_label, o.classification_method_uri, 'Unspecified method'),
                       m.measure_type, m.category_label, m.category_uri, m.ore_value, m.ore_uom,
                       COALESCE(c.commodity_label, c.commodity_uri, '#' || cm.commodity_id),
                       cm.grade_value, cm.grade_uom, cm.commodity_amount_value, cm.commodity_amount_uom
                FROM ore_measure_observation o
                JOIN ore_measure m ON m.observation_id = o.id
                JOIN commodity_measure cm ON cm.ore_measure_id = m.id
                LEFT JOIN commodity c ON c.id = cm.commodity_id
                """;
            try (ResultSet rs = st.executeQuery(sql)) {
                while (rs.next()) {
                    String occurrenceId = identifierById.get(rs.getString(1));
                    String date = rs.getString(2);
                    Long time = parseTime(date);
                    if (occurrenceId == null || time == null) continue;
                    String kind = rs.getString(4);
                    String category = rs.getString(5) != null ? rs.getString(5)
                            : rs.getString(6) != null ? lastSegment(rs.getString(6)) : kind;
                    Point p = new Point(occurrenceId, kind, category, rs.getString(3), rs.getString(9), date, time,
                            qty(rs, 12, 13), qty(rs, 10, 11), qty(rs, 7, 8));
                    points.computeIfAbsent(occurrenceId, k -> new ArrayList<>()).add(p);
                }
            }
            return new EstimateStore(occurrences, points);
        }
    }

    private static Qty qty(ResultSet rs, int valueColumn, int uomColumn) throws SQLException {
        double value = rs.getDouble(valueColumn);
        Double boxed = rs.wasNull() ? null : value;
        String uom = rs.getString(uomColumn);
        return boxed == null && uom == null ? null : new Qty(boxed, uom);
    }

    private static String lastSegment(String uri) {
        String[] parts = uri.split("/");
        for (int i = parts.length - 1; i >= 0; i--) if (!parts[i].isEmpty()) return parts[i];
        return uri;
    }

    /** Epoch milliseconds (UTC) of an xsd date / dateTime, as the browser's Date.parse reads them. */
    static Long parseTime(String date) {
        if (date == null || date.isBlank()) return null;
        String d = date.trim();
        try {
            if (d.length() == 4) d += "-01-01";
            else if (d.length() == 7) d += "-01";
            if (d.length() == 10) return LocalDate.parse(d).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli();
            return OffsetDateTime.parse(d).toInstant().toEpochMilli();
        } catch (DateTimeParseException e) {
            return null;
        }
    }
}
