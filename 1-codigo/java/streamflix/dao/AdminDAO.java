package streamflix.dao;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Consultas de solo lectura para el panel del administrador (sirven en MySQL y en PostgreSQL). */
public class AdminDAO {

    private static final DateTimeFormatter FORMATO = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private static String ahora() {
        return Conexion.sql("NOW()", "LOCALTIMESTAMP");
    }

    private static String haceSieteDias() {
        return Conexion.sql("NOW() - INTERVAL 7 DAY", "LOCALTIMESTAMP - INTERVAL '7 days'");
    }

    private static final String COLUMNAS_CUENTA =
            "u.id, u.nombre_completo, u.usuario, u.correo, u.edad, u.creado_en, "
            + "(SELECT COUNT(*) FROM perfiles p WHERE p.usuario_id = u.id) AS perfiles, "
            + "(SELECT MAX(v.visto_en) FROM vistas v JOIN perfiles p ON p.id = v.perfil_id WHERE p.usuario_id = u.id) AS ultima_vista, "
            + "(SELECT MAX(c.fecha) FROM calificaciones c JOIN perfiles p ON p.id = c.perfil_id WHERE p.usuario_id = u.id) AS ultima_calificacion, ";

    private static String consultaCuentas(String donde) {
        return "SELECT " + COLUMNAS_CUENTA
                + "CASE WHEN u.bloqueado_hasta > " + ahora() + " THEN 1 ELSE 0 END AS bloqueado, "
                + "CASE WHEN u.creado_en >= " + haceSieteDias() + " THEN 1 ELSE 0 END AS nuevo "
                + "FROM usuarios u " + donde;
    }

    /** Todas las cuentas, de la más nueva a la más antigua. */
    public List<Map<String, Object>> usuarios() throws SQLException {
        List<Map<String, Object>> lista = new ArrayList<>();
        try (Connection c = Conexion.abrir();
             PreparedStatement ps = c.prepareStatement(consultaCuentas("ORDER BY u.creado_en DESC, u.id DESC"));
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) lista.add(leerCuenta(rs));
        }
        return lista;
    }

    public Map<String, Object> cuenta(int id) throws SQLException {
        try (Connection c = Conexion.abrir();
             PreparedStatement ps = c.prepareStatement(consultaCuentas("WHERE u.id = ?"))) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? leerCuenta(rs) : null;
            }
        }
    }

    private Map<String, Object> leerCuenta(ResultSet rs) throws SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", rs.getInt("id"));
        m.put("nombre", rs.getString("nombre_completo"));
        m.put("usuario", rs.getString("usuario"));
        m.put("correo", rs.getString("correo"));
        m.put("edad", rs.getInt("edad"));
        Timestamp creado = rs.getTimestamp("creado_en");
        m.put("registro", fecha(creado));
        m.put("registroOrden", creado == null ? 0 : creado.getTime());
        m.put("perfiles", rs.getInt("perfiles"));
        Timestamp v = rs.getTimestamp("ultima_vista"), c = rs.getTimestamp("ultima_calificacion");
        Timestamp ultima = v == null ? c : (c == null || v.after(c) ? v : c);
        m.put("ultimaActividad", ultima == null ? "Sin actividad todavía" : fecha(ultima));
        m.put("bloqueado", rs.getInt("bloqueado") == 1);
        m.put("nuevo", rs.getInt("nuevo") == 1);
        return m;
    }

    /** Cuántas cuentas, perfiles, calificaciones y vistas hay, y el género que más eligen los perfiles. */
    public Map<String, Object> totales() throws SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        try (Connection c = Conexion.abrir()) {
            m.put("usuarios", contar(c, "SELECT COUNT(*) FROM usuarios"));
            m.put("perfiles", contar(c, "SELECT COUNT(*) FROM perfiles"));
            m.put("calificaciones", contar(c, "SELECT COUNT(*) FROM calificaciones"));
            m.put("vistas", contar(c, "SELECT COUNT(*) FROM vistas"));
            try (PreparedStatement ps = c.prepareStatement(
                    "SELECT g.nombre, COUNT(*) AS n FROM perfil_gustos pg JOIN generos g ON g.id = pg.genero_id "
                    + "GROUP BY g.nombre ORDER BY n DESC, g.nombre LIMIT 1");
                 ResultSet rs = ps.executeQuery()) {
                m.put("generoFavorito", rs.next() ? rs.getString(1) : "Sin datos");
            }
        }
        return m;
    }

    private static long contar(Connection c, String sql) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql); ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getLong(1) : 0;
        }
    }

    /** Lo que vio un perfil, lo más reciente primero. */
    public List<Map<String, Object>> vistas(int perfilId) throws SQLException {
        List<Map<String, Object>> lista = new ArrayList<>();
        try (Connection c = Conexion.abrir();
             PreparedStatement ps = c.prepareStatement(
                     "SELECT pelicula_id, minutos, visto_en FROM vistas WHERE perfil_id = ? ORDER BY visto_en DESC, pelicula_id")) {
            ps.setInt(1, perfilId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("peliculaId", rs.getInt(1));
                    m.put("minutos", rs.getInt(2));
                    m.put("fecha", fecha(rs.getTimestamp(3)));
                    lista.add(m);
                }
            }
        }
        return lista;
    }

    /** Las estrellas que puso un perfil, lo más reciente primero. */
    public List<Map<String, Object>> calificaciones(int perfilId) throws SQLException {
        List<Map<String, Object>> lista = new ArrayList<>();
        try (Connection c = Conexion.abrir();
             PreparedStatement ps = c.prepareStatement(
                     "SELECT pelicula_id, estrellas, fecha FROM calificaciones WHERE perfil_id = ? ORDER BY fecha DESC, pelicula_id")) {
            ps.setInt(1, perfilId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("peliculaId", rs.getInt(1));
                    m.put("estrellas", rs.getInt(2));
                    m.put("fecha", fecha(rs.getTimestamp(3)));
                    lista.add(m);
                }
            }
        }
        return lista;
    }

    private static String fecha(Timestamp t) {
        return t == null ? "" : t.toLocalDateTime().format(FORMATO);
    }
}
