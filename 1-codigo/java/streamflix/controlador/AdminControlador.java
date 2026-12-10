package streamflix.controlador;

import com.sun.net.httpserver.HttpExchange;
import java.util.Map;
import streamflix.servicio.AdminServicio;
import streamflix.servicio.ErrorUsuario;
import streamflix.servicio.Sesion;

/** Rutas /api/admin: solo para la sesión del administrador y solo de lectura. */
public class AdminControlador extends Controlador {

    private final AdminServicio admin = new AdminServicio();

    @Override
    protected void atender(HttpExchange ex, String ruta) throws Exception {
        Sesion s = sesion(ex);
        if (!s.isAdmin()) throw new ErrorUsuario("Esta página es solo para el administrador.", "sesion", 403);
        exigirMetodo(ex, "GET");
        switch (ruta) {
            case "/resumen" -> {
                Map<String, Object> r = admin.resumen();
                r.put("ok", true);
                responder(ex, 200, r);
            }
            case "/usuario" -> ok(ex, "usuario", admin.detalle(entero(parametros(ex).get("id"), "id")));
            default -> throw rutaDesconocida(ruta);
        }
    }
}
