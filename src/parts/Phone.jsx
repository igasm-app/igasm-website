/* global __FILMS__ -- what lies in public/film when the site is built (vite.config.js) */
// The thing under the covers: a plain dark body with a thin warm edge. Its glass shows the app itself, one page for each
// sentence. No picture is asked for before it is needed; bed/film.js does that.
const PAGES = ["home", "keep", "night", "cycle"];

export default function Phone() {
  return (
    <div className="way" aria-hidden="true">
      <div className="phone">
        <div className="body">
          <div className="glass">
            {PAGES.map((name, i) => (
              <div key={name} className={i ? "shot" : "shot on"} data-shot={name} data-film={__FILMS__.films.includes(name) ? "yes" : undefined} data-last={__FILMS__.lasts.includes(name) ? "yes" : undefined}>
                {i === 0 && (
                  <noscript>
                    <img src="/film/home.jpg" width="720" height="1564" alt="" />
                  </noscript>
                )}
              </div>
            ))}
            <i className="ember" />
            <i className="wakes" />
          </div>
        </div>
      </div>
    </div>
  );
}
