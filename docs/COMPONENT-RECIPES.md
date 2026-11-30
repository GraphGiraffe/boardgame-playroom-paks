# Компоненты для автора пака

Порядок работы, дизайн и проверка взаимодействий описаны в [руководстве реализации](GAME-IMPLEMENTATION-GUIDE.md). Ближайший пример по каждому из 18 паков есть в [аудите SDK](SDK-GAPS.md).

Для первого прототипа выберите ближайший пример по действию игрока. Домен определяет, что разрешено текущему участнику. Presentation передаёт проекцию в SDK. Жесты, выбор кнопками, фокус, звук, масштаб и анимацию исполняет приложение.

| Что нужно | Что использовать | Где посмотреть |
|---|---|---|
| Команда на карточке игрока и в результатах | Передайте в scene.players[].team идентификатор, локализованную подпись и цвет. Хост рисует круглый жетон. В иллюстрации SDK вызовите PlayroomShared.teamPiece('water', 'token') или teamPiece('water', 'tile'). Для печатной иллюстрации используйте team-water.svg, team-fire.svg, team-air.svg, team-earth.svg, team-light.svg или team-dark.svg. | packs/shlyapa/presentation/scene.js |
| Квадратная масть стихии | element-air.svg, element-earth.svg, element-water.svg и element-fire.svg повторяют печать elemental-deck.suitBadge. Подключите только используемые файлы через link-shared. | shared/assets и shared/asset-packs/elemental-deck |
| Физическая карта, кость, фишка или счётчик | Выберите тип и вариант в shared/assets/catalog.json. Сохраняйте пропорции и масштабируйте обводку, торец, тень, печать и угловые знаки вместе. Для миниатюры используйте тот же рисунок. | shared/presentation, shared/components |
| Колода слов, пасы, зачёт и пересмотр | scene.wordCards выводит запас, две стопки, карточку 7:5 и кнопки. Для правил используйте PlayroomShared.wordCardExample. После свайпа полёт начинается из положения отпускания, а нейтральное смещение возвращает карту. | packs/shlyapa/presentation |
| Выбор игрока, карточки, места | scene.playerChoices для панелей выбора, scene.interactions для источника и назначения, inventoryLayout для зон. Места игрока, стола и зрителей в лобби формирует приложение по возможностям игры. | SDK contracts.d.ts, packs/one-oh-one |
| Рисунок, список ответов и итоги | scene.canvas передаёт команды инструментов и операции рисунка. Подключайте команду зачёта только у разрешённого игрока. Галерея итогов читает историю рисунков. | packs/kalyakodil/presentation/scene.js |
| Время, прогресс и звуки | scene.clock содержит startedAt, deadline, phase, player и gameplay. Используйте единые часы и звуки timer.start, timer.high, timer.low, timer.end. Остальные события выбирают звук из shared/sounds/standard-sounds.json. | packs/kalyakodil и packs/shlyapa |
| Окна, голосование и списки действий | Обычные действия идут в options/controls соответствующей сцены, второстепенные — в menuActions. Используйте штатные панели, кнопки, медальоны и счётчики. Для тайного одновременного выбора есть shared/domain/decision-window.js. | SDK contracts.d.ts и shared/domain |
| Настройки и правила | Для режима команд есть preview.kind=teams и teamSizes. Для простого параметра подойдут preview.kind=symbol и icon. Иллюстрации правил используют те же компоненты, что партия. | packs/shlyapa/settings.json и presentation/rule-illustrations.js |

## Перед передачей пака

1. Заполните manifest.json. Сверьте ID, версию, engineApi/viewApi, stateVersion, число игроков, режимы, обложку, языки, пути rules/view, зависимости и описание изменений. Проверьте пересечение указанных мест и ограничений режима. Сгенерированный manifest.js обновляет сборщик.
2. Напишите короткие правила для первого хода и полные для спорных случаев. Опишите подготовку, доступные действия, подсчёт и конец игры. Откройте обе версии из меню; проверьте подписи рисунков, примеры победы и ничьей.
3. Для каждого параметра задайте допустимый default, локализованные подписи, описание эффекта и подходящий предпросмотр. Сгруппируйте связи. Проверьте сброс, хотсит и недопустимые сочетания. Для числового шага используйте штатный инкрементальный контрол там, где он подходит.
4. Откройте одну позицию в портрете, ландшафте и в представлении наблюдателя. Сверьте границы карт, область нажатия, длинные имена, миниатюры и неподвижность соседних кнопок при смене фазы. Проверьте альтернативу жесту, отмену жеста, повторное быстрое нажатие, тихий режим и уменьшение движения.
5. Соберите пак, установите артефакт в обычное приложение, сыграйте до результата и откройте историю. Проверьте, что закрытая карта и подготовленная следующая карта доступны только разрешённому зрителю проекции.


## Square energy grid

The `energy-grid-v1` feature exposes a 4×4 grid of square cards through
`scene.energyGrid`. Use public slots with `kind: null` for closed cards.
Only open cards carry an element. The host reuses square card frames,
element icons and round tokens to show collected charges. The pack owns
all deadlines, scoring, cancellation pairs and available commands. For a
public tabletop with no private handoff, `capabilities.publicHandoff` passes
control at the end of the authority phase. `PlayroomShared.energyCard`
reuses the board and order card prints for inert rulebook examples.
See [Unstable Rift](../packs/unstable-rift/README.md).
