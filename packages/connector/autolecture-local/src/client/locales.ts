/** Copy of the AutoLecture (this computer) row page on the Plugins page. */

/** Locale namespace of the plugin's browser half. */
export const NS = 'autolecture-local'

/** English copy; its keys define {@link AutoLectureLocalKey}. */
export const en = {
  'summary': 'The command that starts al-mcp on this computer.',
  'command.label': 'Command that starts al-mcp',
  'command.hint': 'A program name on PATH or a full path, such as ~/al-mcp/.venv/bin/al-mcp.',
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
export type AutoLectureLocalKey = keyof typeof en

/** Simplified Chinese copy. */
export const zh = {
  'summary': '这台电脑上启动 al-mcp 的命令。',
  'command.label': '启动 al-mcp 的命令',
  'command.hint': 'PATH 里的程序名，或完整路径，例如 ~/al-mcp/.venv/bin/al-mcp。',
  'command.invalid': '填程序名或路径，留空则用默认值。',
  'overridden': '已覆盖',
  'reset': '恢复默认',
  'readOnly': '本部署的设置为只读。',
  'unavailable': '该插件当前未加载，暂时无法配置。',
  'save': '保存',
  'saving': '保存中…',
  'saveFailed': '本部署没有接受这些值，已保留供你修改。',
} satisfies Record<AutoLectureLocalKey, string>

/** Japanese copy. */
export const ja = {
  'summary': 'このコンピューターで al-mcp を起動するコマンド。',
  'command.label': 'al-mcp を起動するコマンド',
  'command.hint': 'PATH 上のプログラム名、または ~/al-mcp/.venv/bin/al-mcp のような完全なパス。',
  'command.invalid': 'プログラム名かパスを入力するか、空欄のままにするとデフォルトが使用されます。',
  'overridden': '上書き済み',
  'reset': 'デフォルトに戻す',
  'readOnly': 'このデプロイでは設定が読み取り専用で保存されます。',
  'unavailable': 'このプラグインは読み込まれていないため、現在設定できません。',
  'save': '保存',
  'saving': '保存中…',
  'saveFailed': 'デプロイがこれらの値を受け付けませんでした。修正のため残されています。',
} satisfies Record<AutoLectureLocalKey, string>

/** Spanish copy. */
export const es = {
  'summary': 'El comando que inicia al-mcp en este ordenador.',
  'command.label': 'Comando que inicia al-mcp',
  'command.hint': 'Un nombre de programa en PATH o una ruta completa, como ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Introduce un nombre de programa o una ruta, o déjalo en blanco para usar el valor predeterminado.',
  'overridden': 'Anulado',
  'reset': 'Restablecer los valores predeterminados',
  'readOnly': 'Esta implementación almacena configuraciones de solo lectura.',
  'unavailable': 'Este complemento no está cargado, por lo que no se puede configurar en este momento.',
  'save': 'Guardar',
  'saving': 'Guardando…',
  'saveFailed': 'El despliegue no aceptó estos valores; quedaron para que usted los corrigiera.',
} satisfies Record<AutoLectureLocalKey, string>

/** French copy. */
export const fr = {
  'summary': 'La commande qui démarre al-mcp sur cet ordinateur.',
  'command.label': 'Commande qui démarre al-mcp',
  'command.hint': 'Un nom de programme présent dans PATH ou un chemin complet, comme ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Saisissez un nom de programme ou un chemin, ou laissez vide pour utiliser la valeur par défaut.',
  'overridden': 'Remplacé',
  'reset': 'Réinitialiser aux valeurs par défaut',
  'readOnly': 'Ce déploiement stocke les paramètres en lecture seule.',
  'unavailable': 'Ce plugin n\'est pas chargé, il ne peut donc pas être configuré pour le moment.',
  'save': 'Enregistrer',
  'saving': 'Sauvegarde…',
  'saveFailed': 'Le déploiement n\'a pas accepté ces valeurs ; ils vous ont été laissés à corriger.',
} satisfies Record<AutoLectureLocalKey, string>

/** German copy. */
export const de = {
  'summary': 'Der Befehl, der al-mcp auf diesem Computer startet.',
  'command.label': 'Befehl, der al-mcp startet',
  'command.hint': 'Ein Programmname im PATH oder ein vollständiger Pfad, etwa ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Geben Sie einen Programmnamen oder Pfad ein, oder lassen Sie das Feld leer, um den Standard zu verwenden.',
  'overridden': 'Überschrieben',
  'reset': 'Auf Standard zurücksetzen',
  'readOnly': 'Diese Bereitstellung speichert Einstellungen schreibgeschützt.',
  'unavailable': 'Dieses Plugin ist nicht geladen und kann daher derzeit nicht konfiguriert werden.',
  'save': 'Speichern',
  'saving': 'Speichern…',
  'saveFailed': 'Die Bereitstellung hat diese Werte nicht akzeptiert. Sie mussten sie korrigieren.',
} satisfies Record<AutoLectureLocalKey, string>

/** Russian copy. */
export const ru = {
  'summary': 'Команда, запускающая al-mcp на этом компьютере.',
  'command.label': 'Команда, запускающая al-mcp',
  'command.hint': 'Имя программы из PATH или полный путь, например ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Введите имя программы или путь либо оставьте поле пустым, чтобы использовать значение по умолчанию.',
  'overridden': 'Переопределено',
  'reset': 'Сбросить настройки по умолчанию',
  'readOnly': 'В этом развертывании параметры сохраняются только для чтения.',
  'unavailable': 'Этот плагин не загружен, поэтому его невозможно настроить прямо сейчас.',
  'save': 'Сохранить',
  'saving': 'Сохранение…',
  'saveFailed': 'Развертывание не приняло эти значения; их оставили вам на исправление.',
} satisfies Record<AutoLectureLocalKey, string>

/** Portuguese copy. */
export const pt = {
  'summary': 'O comando que inicia o al-mcp neste computador.',
  'command.label': 'Comando que inicia o al-mcp',
  'command.hint': 'Um nome de programa no PATH ou um caminho completo, como ~/al-mcp/.venv/bin/al-mcp.',
  'command.invalid': 'Insira um nome de programa ou um caminho, ou deixe em branco para usar o padrão.',
  'overridden': 'Substituído',
  'reset': 'Redefinir para o padrão',
  'readOnly': 'Esta implantação armazena configurações somente leitura.',
  'unavailable': 'Este plugin não está carregado, portanto não pode ser configurado agora.',
  'save': 'Salvar',
  'saving': 'Salvando…',
  'saveFailed': 'A implantação não aceitou esses valores; eles foram deixados para você corrigir.',
} satisfies Record<AutoLectureLocalKey, string>
