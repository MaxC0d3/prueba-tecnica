export const SiteFooter = (
  <footer className="site-footer">
    <nav className="site-footer-ctas" aria-label="Contacto">
      <a href="/tiendas">Tiendas</a>
      <a href="mailto:tusamigos@cemaco.com">tusamigos@cemaco.com</a>
      <a
        href="https://api.whatsapp.com/send/?phone=%2B50224999990&amp;text&amp;app_absent=0"
        target="_blank"
        rel="noopener noreferrer"
      >
        Compra por WhatsApp
      </a>
      <a href="tel:+50224999990">(502) 2499-9990</a>
      <a
        href="https://api.whatsapp.com/send/?phone=%2B50224999990&amp;text&amp;app_absent=0"
        target="_blank"
        rel="noopener noreferrer"
      >
        Chat en línea
      </a>
    </nav>
    <div className="site-footer-body">
      <div className="site-footer-identity">
        <a className="site-footer-logo" href="/">
          Cemaco
        </a>
        <p>
          Mantengámonos <strong>en contacto</strong>
        </p>
        <nav
          className="site-footer-social"
          aria-label="Redes sociales de Cemaco"
        >
          <a
            href="https://www.tiktok.com/@cemacogt_oficial?_t=8nYaIo29LN8&amp;_r=1"
            target="_blank"
            rel="noopener noreferrer"
          >
            TikTok
          </a>
          <a
            href="https://www.facebook.com/cemacogt"
            target="_blank"
            rel="noopener noreferrer"
          >
            Facebook
          </a>
          <a
            href="https://www.instagram.com/cemacoguate/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
          <a
            href="https://twitter.com/cemaco_gt"
            target="_blank"
            rel="noopener noreferrer"
          >
            X
          </a>
          <a
            href="https://www.youtube.com/user/cemacogt"
            target="_blank"
            rel="noopener noreferrer"
          >
            YouTube
          </a>
          <a
            href="https://www.pinterest.com.mx/cemacoguatemala/_created/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Pinterest
          </a>
        </nav>
        <p>Juguetón</p>
        <nav
          className="site-footer-social"
          aria-label="Redes sociales de Juguetón"
        >
          <a
            href="https://www.tiktok.com/@cemacogt_oficial?_t=8nYaIo29LN8&amp;_r=1"
            target="_blank"
            rel="noopener noreferrer"
          >
            TikTok
          </a>
          <a
            href="https://www.facebook.com/JuguetonGuatemala"
            target="_blank"
            rel="noopener noreferrer"
          >
            Facebook
          </a>
          <a
            href="https://www.instagram.com/juguetongt/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
          <a
            href="https://twitter.com/cemaco_gt"
            target="_blank"
            rel="noopener noreferrer"
          >
            X
          </a>
          <a
            href="https://www.youtube.com/user/cemacogt"
            target="_blank"
            rel="noopener noreferrer"
          >
            YouTube
          </a>
          <a
            href="https://www.pinterest.com/cemacoguatemala/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Pinterest
          </a>
        </nav>
        <div className="site-footer-newsletter">
          <h2>Suscríbete</h2>
          <label htmlFor="site-newsletter">
            Recibe ofertas, beneficios y noticias (suscripción no disponible)
          </label>
          <div>
            <input
              id="site-newsletter"
              placeholder="Email"
              type="email"
              disabled
            />
            <button type="button" disabled>
              Suscribirme
            </button>
          </div>
        </div>
      </div>
      <nav className="site-footer-links" aria-label="Información de Cemaco">
        <section>
          <h2>Servicios</h2>
          <a href="/instalaciones">Instalaciones</a>
          <a href="/tiendas">Tiendas</a>
          <a href="/privilegio">Privilegio</a>
          <a href="https://empresas.cemaco.com/">Servicio a empresas</a>
          <a href="/registro-de-regalos/boda">Bodas</a>
          <a href="/actividades">Actividades</a>
        </section>
        <section>
          <h2>Nuestros valores</h2>
          <a href="/sostenibilidad">Sostenibilidad</a>
          <a href="/garantia-total">Garantía total</a>
          <a href="/sostenibilidad">Sistema B</a>
          <h2>Venta en línea</h2>
          <a href="/autoservicio">Retirar en tienda</a>
          <a href="/metodos-de-pago">Métodos de pago</a>
          <a href="/preguntas-frecuentes">Preguntas frecuentes</a>
        </section>
        <section>
          <h2>Grupo Cemaco</h2>
          <a href="/trabajaencemaco">Únete a nuestro equipo</a>
          <a href="/sostenibilidad">Sobre nosotros</a>
          <a href="/proveedores">Deseas ser proveedor</a>
          <a href="/jugueton">Juguetón</a>
          <a href="/bebe-jugueton">Bebé Juguetón</a>
        </section>
      </nav>
      <aside className="site-footer-aside">
        <div className="site-reviews">
          <img
            src="/yotpo-badge.webp"
            alt=""
            width="110"
            height="100"
            fetchPriority="high"
          />
          <strong>634K ★★★★★</strong>
          <span>Opiniones certificadas</span>
          <small>Desarrollado por YOTPO</small>
        </div>
        <div className="site-badge">
          <img
            src="/empresa-b.webp"
            alt="Empresa B Certificada"
            width="62"
            height="102"
          />
          <div>
            <h2>Somos una empresa B</h2>
            <p>
              Estamos orgullosos de ser reconocidos por los más altos estándares
              de sostenibilidad social y ambiental.
            </p>
            <a href="/sostenibilidad">Conoce más</a>
          </div>
        </div>
        <nav className="site-footer-legal" aria-label="Información legal">
          <a href="/privacidad-y-seguridad">Privacidad</a>
          <a href="/terminos-y-condiciones">Términos y condiciones</a>
        </nav>
      </aside>
    </div>
  </footer>
);
