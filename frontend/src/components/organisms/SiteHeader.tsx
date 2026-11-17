export const SiteHeader = (
  <header className="site-header">
    <a
      className="skip-link"
      href="#main-content"
      onClick={(event) => {
        event.preventDefault();
        document.getElementById("main-content")?.focus();
      }}
    >
      Saltar al contenido principal
    </a>
    <div className="site-header-top">
      <nav className="site-brand-tabs" aria-label="Marcas Cemaco">
        <a href="/jugueton">Juguetón</a>
        <a href="/" aria-label="Cemaco">
          <img
            src="/cemaco-logo.png"
            alt="Cemaco"
            width="92"
            height="21"
          />
        </a>
      </nav>
      <div className="site-promotions" aria-label="Promociones">
        <span>
          <strong>Súper precios.</strong>{" "}
          <a href="/superblack">Ver súper precios</a>
        </span>
        <span>
          <strong>Explora nuestras novedades.</strong>{" "}
          <a href="/novedades">Ver novedades</a>
        </span>
        <span>
          <strong>
            Envío gratis a todo el país en compras mayores a Q250.
          </strong>{" "}
          <a href="/preguntas-frecuentes">Ver restricciones</a>
        </span>
      </div>
      <a
        className="site-company-link"
        href="/servicio-empresas"
        target="_blank"
        rel="noopener noreferrer"
      >
        ¿Eres empresa? - Conoce los beneficios
      </a>
    </div>
    <div className="site-header-main">
      <a className="site-main-logo" href="/" aria-label="Cemaco">
        <img
          src="/cemaco-home-logo.png"
          alt="Cemaco"
          width="162"
          height="37"
        />
      </a>
      <search
        className="site-search"
        aria-label="Búsqueda de Cemaco no disponible"
      >
        <input
          type="search"
          placeholder="Búsqueda no disponible"
          aria-label="Búsqueda no disponible"
          disabled
        />
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="7" />
          <path d="m16 16 5 5" />
        </svg>
      </search>
      <a className="site-login" href="#login">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="9" r="3" />
          <path d="M5 19c1.5-3.2 4-4.8 7-4.8s5.5 1.6 7 4.8" />
        </svg>
        <span>Iniciar sesión</span>
      </a>
      <span className="site-cart" role="img" aria-label="Carrito de compras">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 3h2l2.4 12.5h12.2L21 7H5" />
          <circle cx="9" cy="20" r="1" />
          <circle cx="18" cy="20" r="1" />
        </svg>
      </span>
    </div>
  </header>
);
