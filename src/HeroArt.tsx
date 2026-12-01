import art from './assets/hero-walk.png'

/** Hero banner illustration (Safe City Lifestyle): the group's chosen artwork, blended into the banner background.
 *  It fades in from the left so the text stays clear. The picture is still; only the text fades in. */
export function HeroArt() {
  return <img src={art} alt="" aria-hidden="true" draggable={false} className="hero-art absolute right-0 bottom-0 h-full w-auto max-w-none select-none pointer-events-none" />
}
