/** Copy of the AutoLecture row page on the Plugins page. */

/** Locale namespace of the AutoLecture plugin's browser half. */
export const NS = 'autolecture'

/** English copy; its keys define {@link AutoLectureKey}. */
export const en = {
  'summary': 'Choose where AutoLecture runs: in the cloud or on this computer.',
  'mode.title': 'Where AutoLecture runs',
  'mode.cloud': 'Cloud',
  'mode.local': 'This computer',
  'mode.cloudHint': 'The tools run on the AutoLecture server with your AutoLecture account, and your films are kept there.',
  'mode.localHint': 'The tools run on this computer through al-mcp, with no sign-in, and a film is a folder on this computer.',
  'command.label': 'Command that starts al-mcp',
  'command.hint': 'Used on this computer only: a program name on PATH or a full path, such as ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Enter a program name or path, or leave blank to use the default.',
  'overridden': 'Overridden',
  'reset': 'Reset to default',
  'readOnly': 'This deployment stores settings read-only.',
  'unavailable': 'This plugin is not loaded, so it cannot be configured right now.',
  'save': 'Save',
  'saving': 'Saving…',
  'saveFailed': 'The deployment did not accept these values; they were left for you to correct.',
}

/** Every key the row page renders. */
export type AutoLectureKey = keyof typeof en

/** Simplified Chinese copy. */
export const zh = {
  'summary': '选择 AutoLecture 在哪里运行：云端，或这台电脑。',
  'mode.title': 'AutoLecture 在哪里运行',
  'mode.cloud': '云端',
  'mode.local': '这台电脑',
  'mode.cloudHint': '工具在 AutoLecture 的服务器上运行，用你的 AutoLecture 账号，片子也存在那里。',
  'mode.localHint': '工具由这台电脑上的 al-mcp 运行，不用登录，片子是这台电脑上的文件夹。',
  'command.label': '启动 al-mcp 的命令',
  'command.hint': '只在这台电脑上运行时使用：PATH 里的程序名，或完整路径，例如 ~/al-mcp/.venv/bin/al-mcp。',
  'command.invalid': '填程序名或路径，留空则用默认值。',
  'overridden': '已覆盖',
  'reset': '恢复默认',
  'readOnly': '本部署的设置为只读。',
  'unavailable': '该插件当前未加载，暂时无法配置。',
  'save': '保存',
  'saving': '保存中…',
  'saveFailed': '本部署没有接受这些值，已保留供你修改。',
} satisfies Record<AutoLectureKey, string>

/** Japanese copy. */
export const ja = {
  'summary': 'AutoLecture を実行する場所を選びます：クラウド、またはこのコンピューター。',
  'mode.title': 'AutoLecture を実行する場所',
  'mode.cloud': 'クラウド',
  'mode.local': 'このコンピューター',
  'mode.cloudHint': 'ツールは AutoLecture のサーバーで AutoLecture アカウントを使って動き、作品もそこに保存されます。',
  'mode.localHint': 'ツールはこのコンピューターの al-mcp で動きます。サインインは不要で、作品はこのコンピューターのフォルダーです。',
  'command.label': 'al-mcp を起動するコマンド',
  'command.hint': 'このコンピューターで実行するときだけ使います：PATH 上のプログラム名、または ~/al-mcp/.venv/bin/al-mcp のような完全なパス。',
  'command.invalid': 'プログラム名かパスを入力するか、空欄のままにするとデフォルトが使用されます。',
  'overridden': '上書き済み',
  'reset': 'デフォルトに戻す',
  'readOnly': 'このデプロイでは設定が読み取り専用で保存されます。',
  'unavailable': 'このプラグインは読み込まれていないため、現在設定できません。',
  'save': '保存',
  'saving': '保存中…',
  'saveFailed': 'デプロイがこれらの値を受け付けませんでした。修正のため残されています。',
} satisfies Record<AutoLectureKey, string>

/** Spanish copy. */
export const es = {
  'summary': 'Elige dónde se ejecuta AutoLecture: en la nube o en este ordenador.',
  'mode.title': 'Dónde se ejecuta AutoLecture',
  'mode.cloud': 'Nube',
  'mode.local': 'Este ordenador',
  'mode.cloudHint': 'Las herramientas se ejecutan en el servidor de AutoLecture con tu cuenta de AutoLecture, y tus películas se guardan allí.',
  'mode.localHint': 'Las herramientas se ejecutan en este ordenador mediante al-mcp, sin iniciar sesión, y una película es una carpeta de este ordenador.',
  'command.label': 'Comando que inicia al-mcp',
  'command.hint': 'Solo se usa en este ordenador: un nombre de programa en PATH o una ruta completa, como ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Introduce un nombre de programa o una ruta, o déjalo en blanco para usar el valor predeterminado.',
  'overridden': 'Anulado',
  'reset': 'Restablecer los valores predeterminados',
  'readOnly': 'Esta implementación almacena configuraciones de solo lectura.',
  'unavailable': 'Este complemento no está cargado, por lo que no se puede configurar en este momento.',
  'save': 'Guardar',
  'saving': 'Guardando…',
  'saveFailed': 'El despliegue no aceptó estos valores; quedaron para que usted los corrigiera.',
} satisfies Record<AutoLectureKey, string>

/** French copy. */
export const fr = {
  'summary': 'Choisissez où AutoLecture s\'exécute : dans le cloud ou sur cet ordinateur.',
  'mode.title': 'Où AutoLecture s\'exécute',
  'mode.cloud': 'Cloud',
  'mode.local': 'Cet ordinateur',
  'mode.cloudHint': 'Les outils s\'exécutent sur le serveur AutoLecture avec votre compte AutoLecture, et vos films y sont conservés.',
  'mode.localHint': 'Les outils s\'exécutent sur cet ordinateur via al-mcp, sans connexion, et un film est un dossier de cet ordinateur.',
  'command.label': 'Commande qui démarre al-mcp',
  'command.hint': 'Utilisée sur cet ordinateur uniquement : un nom de programme présent dans PATH ou un chemin complet, comme ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Saisissez un nom de programme ou un chemin, ou laissez vide pour utiliser la valeur par défaut.',
  'overridden': 'Remplacé',
  'reset': 'Réinitialiser aux valeurs par défaut',
  'readOnly': 'Ce déploiement stocke les paramètres en lecture seule.',
  'unavailable': 'Ce plugin n\'est pas chargé, il ne peut donc pas être configuré pour le moment.',
  'save': 'Enregistrer',
  'saving': 'Sauvegarde…',
  'saveFailed': 'Le déploiement n\'a pas accepté ces valeurs ; ils vous ont été laissés à corriger.',
} satisfies Record<AutoLectureKey, string>

/** German copy. */
export const de = {
  'summary': 'Wählen Sie, wo AutoLecture läuft: in der Cloud oder auf diesem Computer.',
  'mode.title': 'Wo AutoLecture läuft',
  'mode.cloud': 'Cloud',
  'mode.local': 'Dieser Computer',
  'mode.cloudHint': 'Die Werkzeuge laufen auf dem AutoLecture-Server mit Ihrem AutoLecture-Konto, und Ihre Filme liegen dort.',
  'mode.localHint': 'Die Werkzeuge laufen auf diesem Computer über al-mcp, ohne Anmeldung, und ein Film ist ein Ordner auf diesem Computer.',
  'command.label': 'Befehl, der al-mcp startet',
  'command.hint': 'Nur auf diesem Computer verwendet: ein Programmname im PATH oder ein vollständiger Pfad, etwa ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Geben Sie einen Programmnamen oder Pfad ein, oder lassen Sie das Feld leer, um den Standard zu verwenden.',
  'overridden': 'Überschrieben',
  'reset': 'Auf Standard zurücksetzen',
  'readOnly': 'Diese Bereitstellung speichert Einstellungen schreibgeschützt.',
  'unavailable': 'Dieses Plugin ist nicht geladen und kann daher derzeit nicht konfiguriert werden.',
  'save': 'Speichern',
  'saving': 'Speichern…',
  'saveFailed': 'Die Bereitstellung hat diese Werte nicht akzeptiert. Sie mussten sie korrigieren.',
} satisfies Record<AutoLectureKey, string>

/** Russian copy. */
export const ru = {
  'summary': 'Выберите, где работает AutoLecture: в облаке или на этом компьютере.',
  'mode.title': 'Где работает AutoLecture',
  'mode.cloud': 'Облако',
  'mode.local': 'Этот компьютер',
  'mode.cloudHint': 'Инструменты работают на сервере AutoLecture под вашей учётной записью AutoLecture, и ваши фильмы хранятся там.',
  'mode.localHint': 'Инструменты работают на этом компьютере через al-mcp, без входа, а фильм — это папка на этом компьютере.',
  'command.label': 'Команда, запускающая al-mcp',
  'command.hint': 'Используется только на этом компьютере: имя программы из PATH или полный путь, например ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Введите имя программы или путь либо оставьте поле пустым, чтобы использовать значение по умолчанию.',
  'overridden': 'Переопределено',
  'reset': 'Сбросить настройки по умолчанию',
  'readOnly': 'В этом развертывании параметры сохраняются только для чтения.',
  'unavailable': 'Этот плагин не загружен, поэтому его невозможно настроить прямо сейчас.',
  'save': 'Сохранить',
  'saving': 'Сохранение…',
  'saveFailed': 'Развертывание не приняло эти значения; их оставили вам на исправление.',
} satisfies Record<AutoLectureKey, string>

/** Portuguese copy. */
export const pt = {
  'summary': 'Escolha onde o AutoLecture é executado: na nuvem ou neste computador.',
  'mode.title': 'Onde o AutoLecture é executado',
  'mode.cloud': 'Nuvem',
  'mode.local': 'Este computador',
  'mode.cloudHint': 'As ferramentas são executadas no servidor do AutoLecture com a sua conta AutoLecture, e os seus filmes ficam guardados lá.',
  'mode.localHint': 'As ferramentas são executadas neste computador pelo al-mcp, sem login, e um filme é uma pasta neste computador.',
  'command.label': 'Comando que inicia o al-mcp',
  'command.hint': 'Usado apenas neste computador: um nome de programa no PATH ou um caminho completo, como ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Insira um nome de programa ou um caminho, ou deixe em branco para usar o padrão.',
  'overridden': 'Substituído',
  'reset': 'Redefinir para o padrão',
  'readOnly': 'Esta implantação armazena configurações somente leitura.',
  'unavailable': 'Este plugin não está carregado, portanto não pode ser configurado agora.',
  'save': 'Salvar',
  'saving': 'Salvando…',
  'saveFailed': 'A implantação não aceitou esses valores; eles foram deixados para você corrigir.',
} satisfies Record<AutoLectureKey, string>
