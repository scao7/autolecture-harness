/** Copy of the cloud work page tab. */

/** Locale namespace of the AutoLecture Cloud plugin's browser half. */
export const NS = 'autolecture'

/** English copy; its keys define {@link AutoLectureKey}. */
export const en = {
  'workPage.films': 'AutoLecture films',
  'workPage.asking': 'Opening the work page…',
  'workPage.unavailable': 'The work page did not open. AutoLecture may not be connected: look at the AutoLecture Cloud plugin page in Plugins, then try again.',
  'workPage.retry': 'Try again',
  'workPage.frame': 'AutoLecture work page',
}

/** Every key the work page tab renders. */
export type AutoLectureKey = keyof typeof en

/** Simplified Chinese copy. */
export const zh = {
  'workPage.films': 'AutoLecture 的片子',
  'workPage.asking': '正在打开作品页…',
  'workPage.unavailable': '作品页没有打开。可能是 AutoLecture 还没连接：到「插件」里的 AutoLecture Cloud 页面看一下，然后重试。',
  'workPage.retry': '重试',
  'workPage.frame': 'AutoLecture 作品页',
} satisfies Record<AutoLectureKey, string>

/** Japanese copy. */
export const ja = {
  'workPage.films': 'AutoLecture の作品',
  'workPage.asking': '作品ページを開いています…',
  'workPage.unavailable': '作品ページを開けませんでした。AutoLecture が接続されていない可能性があります。「プラグイン」の AutoLecture Cloud ページを確認してから、もう一度お試しください。',
  'workPage.retry': '再試行',
  'workPage.frame': 'AutoLecture 作品ページ',
} satisfies Record<AutoLectureKey, string>

/** Spanish copy. */
export const es = {
  'workPage.films': 'Películas de AutoLecture',
  'workPage.asking': 'Abriendo la página de trabajo…',
  'workPage.unavailable': 'La página de trabajo no se abrió. Puede que AutoLecture no esté conectado: revisa la página de AutoLecture Cloud en Complementos y vuelve a intentarlo.',
  'workPage.retry': 'Reintentar',
  'workPage.frame': 'Página de trabajo de AutoLecture',
} satisfies Record<AutoLectureKey, string>

/** French copy. */
export const fr = {
  'workPage.films': 'Films AutoLecture',
  'workPage.asking': 'Ouverture de la page de travail…',
  'workPage.unavailable': 'La page de travail ne s\'est pas ouverte. AutoLecture n\'est peut-être pas connecté : consultez la page AutoLecture Cloud dans Plugins, puis réessayez.',
  'workPage.retry': 'Réessayer',
  'workPage.frame': 'Page de travail AutoLecture',
} satisfies Record<AutoLectureKey, string>

/** German copy. */
export const de = {
  'workPage.films': 'AutoLecture-Filme',
  'workPage.asking': 'Die Arbeitsseite wird geöffnet…',
  'workPage.unavailable': 'Die Arbeitsseite wurde nicht geöffnet. Möglicherweise ist AutoLecture nicht verbunden: Sehen Sie auf der AutoLecture-Cloud-Seite unter Plugins nach und versuchen Sie es erneut.',
  'workPage.retry': 'Erneut versuchen',
  'workPage.frame': 'AutoLecture-Arbeitsseite',
} satisfies Record<AutoLectureKey, string>

/** Russian copy. */
export const ru = {
  'workPage.films': 'Фильмы AutoLecture',
  'workPage.asking': 'Открываем рабочую страницу…',
  'workPage.unavailable': 'Рабочая страница не открылась. Возможно, AutoLecture не подключён: проверьте страницу AutoLecture Cloud в разделе «Плагины» и повторите попытку.',
  'workPage.retry': 'Повторить',
  'workPage.frame': 'Рабочая страница AutoLecture',
} satisfies Record<AutoLectureKey, string>

/** Portuguese copy. */
export const pt = {
  'workPage.films': 'Filmes do AutoLecture',
  'workPage.asking': 'Abrindo a página de trabalho…',
  'workPage.unavailable': 'A página de trabalho não abriu. Talvez o AutoLecture não esteja conectado: veja a página do AutoLecture Cloud em Plugins e tente de novo.',
  'workPage.retry': 'Tentar de novo',
  'workPage.frame': 'Página de trabalho do AutoLecture',
} satisfies Record<AutoLectureKey, string>
