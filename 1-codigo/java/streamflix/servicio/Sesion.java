package streamflix.servicio;

/** Persona que inició sesión y el perfil que está usando en este momento. */
public class Sesion {

    private final int usuarioId;
    private final boolean admin;
    private volatile int perfilId;

    public Sesion(int usuarioId) {
        this(usuarioId, false);
    }

    public Sesion(int usuarioId, boolean admin) {
        this.usuarioId = usuarioId;
        this.admin = admin;
    }

    /** true si quien entró es el administrador (solo mira el panel). */
    public boolean isAdmin() {
        return admin;
    }

    public int getUsuarioId() {
        return usuarioId;
    }

    public int getPerfilId() {
        return perfilId;
    }

    public void setPerfilId(int perfilId) {
        this.perfilId = perfilId;
    }

    public boolean tienePerfil() {
        return perfilId > 0;
    }
}
