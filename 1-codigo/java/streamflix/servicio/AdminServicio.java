package streamflix.servicio;

import java.io.IOException;
import java.io.InputStreamReader;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Properties;
import java.util.Set;
import streamflix.dao.AdminDAO;
import streamflix.dao.ListaDAO;
import streamflix.dao.PerfilDAO;
import streamflix.modelo.Pelicula;
import streamflix.modelo.Perfil;
import streamflix.util.Carpeta;
import streamflix.util.Json;

/**
 * Panel del administrador: entra con el usuario «admin» y solo mira.
 * Ve cada cuenta, sus perfiles, lo que vio y calificó, y lo que la IA le recomienda
 * con las preguntas del árbol de decisión. Nunca ve contraseñas ni cambia datos.
 *
 * La contraseña del administrador se guarda cifrada (PBKDF2) en la variable ADMIN_CLAVE_HASH
 * (en Render) o en 1-codigo/configuracion/admin.properties como clave_hash (en la PC).
 */
public class AdminServicio {

    public static final String USUARIO = "admin";
    private static final int INTENTOS = 5;
    private static final long ESPERA_MS = 5 * 60_000L;
    private static final int RECOMENDACIONES = 8;

    private static int fallos;
    private static long bloqueadoHasta;

    private final AdminDAO dao = new AdminDAO();
    private final PerfilDAO perfiles = new PerfilDAO();
    private final ListaDAO listas = new ListaDAO();
    private final RecomendacionServicio recomendaciones = new RecomendacionServicio();

    /** Revisa la contraseña del administrador; tras 5 fallos espera 5 minutos. */
    public static synchronized void ingresar(String clave) {
        long ahora = System.currentTimeMillis();
        if (ahora < bloqueadoHasta) {
            long seg = (bloqueadoHasta - ahora + 999) / 1000;
            throw new ErrorUsuario("Por seguridad el ingreso del administrador está bloqueado. Espera "
                    + (seg >= 60 ? (seg + 59) / 60 + " min." : seg + " s."), "clave", 429);
        }
        String guardada = claveGuardada();
        if (guardada == null)
            throw new ErrorUsuario("El administrador todavía no tiene contraseña configurada.", "clave", 503);
        if (clave == null || clave.isBlank() || !Cifrado.coincide(clave, guardada)) {
            fallos++;
            if (fallos >= INTENTOS) {
                fallos = 0;
                bloqueadoHasta = ahora + ESPERA_MS;
            }
            throw new ErrorUsuario("La contraseña del administrador no es correcta.", "clave", 401);
        }
        fallos = 0;
    }

    private static String claveGuardada() {
        String variable = System.getenv("ADMIN_CLAVE_HASH");
        if (variable != null && !variable.isBlank()) return variable.trim();
        Path archivo = Carpeta.ruta("1-codigo", "configuracion", "admin.properties");
        if (!Files.exists(archivo)) return null;
        Properties p = new Properties();
        try (Reader in = new InputStreamReader(Files.newInputStream(archivo), StandardCharsets.UTF_8)) {
            p.load(in);
        } catch (IOException e) {
            return null;
        }
        String hash = p.getProperty("clave_hash", "").trim();
        return hash.isEmpty() ? null : hash;
    }

    /** Cifras de arriba y la lista de cuentas, cada una con las portadas que más se le recomiendan. */
    public Map<String, Object> resumen() throws SQLException {
        List<Map<String, Object>> usuarios = dao.usuarios();
        for (Map<String, Object> u : usuarios) {
            List<String> portadas = new ArrayList<>();
            for (Perfil p : perfiles.listar((Integer) u.get("id"))) {
                for (Map<String, Object> r : recomendaciones.paraAdmin(p, 2)) {
                    String portada = (String) r.get("portada");
                    if (portada != null && portadas.size() < 4 && !portadas.contains(portada)) portadas.add(portada);
                }
            }
            u.put("portadas", portadas);
        }
        Map<String, Object> totales = dao.totales();
        totales.put("nuevos", usuarios.stream().filter(u -> Boolean.TRUE.equals(u.get("nuevo"))).count());
        return Json.objeto("totales", totales, "usuarios", usuarios);
    }

    /** Todo lo de una cuenta: datos, perfiles con su actividad y las recomendaciones con el árbol. */
    public Map<String, Object> detalle(int usuarioId) throws SQLException {
        Map<String, Object> cuenta = dao.cuenta(usuarioId);
        if (cuenta == null) throw new ErrorUsuario("Esa cuenta ya no existe.", null, 404);
        Map<Integer, Pelicula> catalogo = CacheDatos.peliculas();
        List<Map<String, Object>> lista = new ArrayList<>();
        for (Perfil p : perfiles.listar(usuarioId)) {
            Map<String, Object> m = new LinkedHashMap<>(p.aMapa());
            m.put("vistas", conTitulo(dao.vistas(p.id()), catalogo));
            m.put("calificaciones", conTitulo(dao.calificaciones(p.id()), catalogo));
            List<Map<String, Object>> guardadas = new ArrayList<>();
            Set<Integer> ids = listas.dePerfil(p.id());
            for (int id : ids) {
                Pelicula peli = catalogo.get(id);
                if (peli != null) guardadas.add(Json.objeto("id", id, "titulo", peli.titulo(), "portada", peli.portada()));
            }
            m.put("lista", guardadas);
            m.put("recomendaciones", recomendaciones.paraAdmin(p, RECOMENDACIONES));
            lista.add(m);
        }
        cuenta.put("perfiles", lista);
        return cuenta;
    }

    private static List<Map<String, Object>> conTitulo(List<Map<String, Object>> filas, Map<Integer, Pelicula> catalogo) {
        for (Map<String, Object> f : filas) {
            Pelicula p = catalogo.get((Integer) f.get("peliculaId"));
            f.put("titulo", p == null ? "Título borrado" : p.titulo());
            f.put("portada", p == null ? null : p.portada());
            f.put("tipo", p == null ? "" : p.tipo());
        }
        return filas;
    }
}
