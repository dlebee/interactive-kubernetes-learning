export interface Lesson {
  /** URL slug, used as `#/<id>` */
  id: string
  title: string
  /** Render the lesson into `root`. May return a cleanup function. */
  render: (root: HTMLElement) => void | (() => void)
}

/** One entry in the sidebar. Either a written lesson, or a planned topic (`lesson` omitted). */
export interface NavItem {
  title: string
  lesson?: Lesson
  /** One-line summary, shown on the home page's learning path */
  blurb?: string
  children?: NavItem[]
}

export interface NavSection {
  title: string
  items: NavItem[]
}
