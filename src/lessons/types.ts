export interface Lesson {
  /** URL slug, used as `#/<id>` */
  id: string
  title: string
  /** Sidebar group heading */
  section: string
  /** Short label shown in the numbered badge (e.g. "01") */
  num: string
  /** Not written yet: shown greyed-out in the nav */
  soon?: boolean
  /** Render the lesson into `root`. May return a cleanup function. */
  render?: (root: HTMLElement) => void | (() => void)
}
