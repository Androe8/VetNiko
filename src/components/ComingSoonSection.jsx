import Icon from './Icon.jsx'
import heroPet from './images/hero-pet.jpg'
import dogParkCaptions from './media/dog-park.vtt?url'

const upcomingFeatures = [
  {
    icon: 'pin',
    title: 'Identificación con QR',
    description: 'Una ficha sencilla de compartir para ayudar a que tu mascota regrese a casa.',
  },
  {
    icon: 'calendar',
    title: 'Avisos preventivos',
    description: 'Notificaciones oportunas para vacunas, controles y otros cuidados importantes.',
  },
  {
    icon: 'book',
    title: 'Centro educativo',
    description: 'Guías prácticas para acompañar cada etapa con información confiable.',
  },
]

function ComingSoonSection() {
  return (
    <section className="roadmap-section section-spacing" id="proximamente" aria-labelledby="roadmap-title">
      <div className="page-container">
        <div className="section-heading">
          <span className="eyebrow">El cuidado sigue creciendo</span>
          <h2 id="roadmap-title">Más bienestar, en cada etapa.</h2>
          <p>
            Hoy puedes organizar perfiles y cuidados. Estamos preparando nuevas formas de
            acompañar la salud y seguridad de tu mascota.
          </p>
        </div>

        <div className="roadmap-media-grid">
          <figure className="roadmap-photo">
            <img
              src={heroPet}
              alt="Perro disfrutando al aire libre junto a su familia"
              loading="lazy"
              decoding="async"
            />
            <figcaption>
              <span>Un cuidado más cercano</span>
              <strong>Pequeños hábitos hacen una gran diferencia.</strong>
            </figcaption>
          </figure>

          <article className="roadmap-video-card">
            <div className="roadmap-video-frame">
              <video
                aria-label="Perros jugando en un parque"
                controls
                preload="none"
                poster="https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Dog_park.theora.ogv/330px-Dog_park.theora.ogv.jpg"
              >
                <source
                  src="https://upload.wikimedia.org/wikipedia/commons/5/53/Dog_park.theora.ogv"
                  type="video/ogg"
                />
                <track
                  kind="captions"
                  src={dogParkCaptions}
                  srcLang="es"
                  label="Español"
                />
                Tu navegador no admite este formato.{' '}
                <a href="https://commons.wikimedia.org/wiki/File:Dog_park.theora.ogv">
                  Mira el video en Wikimedia Commons.
                </a>
              </video>
            </div>
            <div className="roadmap-video-copy">
              <span className="feature-eyebrow">Inspiración para su rutina</span>
              <h3>Juego, movimiento y compañía.</h3>
              <p>Un momento de juego al aire libre también puede ser parte de su bienestar.</p>
              <a
                className="roadmap-credit"
                href="https://commons.wikimedia.org/wiki/File:Dog_park.theora.ogv"
                target="_blank"
                rel="noreferrer"
              >
                Video de Rubi2011 · Wikimedia Commons · CC BY-SA 3.0
              </a>
            </div>
          </article>
        </div>

        <div className="roadmap-grid">
          {upcomingFeatures.map((feature) => (
            <article className="roadmap-card" key={feature.title}>
              <span className="roadmap-icon"><Icon name={feature.icon} size={22} /></span>
              <span className="roadmap-status">Próximamente</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default ComingSoonSection
