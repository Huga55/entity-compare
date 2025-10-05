// лис сущностей, где мы ожидаем несовпадения в связи с корректировками
const EXPECTED_MISMATCHED_LIST = [
  {
    name: "EEmbeddedWidgetTypes",
    reason: "Удален const из enum",
  },
  {
    name: "EDashboardLicenseFeature",
    reason: "Удален const из enum",
  },
  {
    name: "TITLE",
    reason:
      "Данный TITLE корректен, он взят из platform, а скрипт находит его в dashboard, у них разные значени",
  },
  {
    name: "IFillDefaultDimensionSettings",
    reason:
      "Тут добавлен третий дженерик для вложенных разрезов в иерархию, сделано для поддержки ленточного графика",
  },
  {
    name: "fillDefaultDimensionSettings",
    reason:
      "Тут добавлен третий дженерик для вложенных разрезов в иерархию, сделано для поддержки ленточного графика",
  },
  {
    name: "TDimensionWithNesting",
    reason: "Тут просто TODO коммент добавлен",
  },
  {
    name: "TSlicedIndicator",
    reason: "Тут просто TODO коммент добавлен",
  },
  {
    name: "TTableIndicator",
    reason: "Поддержка типа в индикаторах таблицы",
  },
  {
    name: "createTableMeasureDisplayRecords",
    reason: "Поддержка типа в индикаторах таблицы",
  },
  {
    name: "TPickByValue",
    reason: "В оригинале нет экспорта (export)",
  },
  {
    name: "TAxisAccessorSettings",
    reason: "В оригинале нет экспорта (export)",
  },
  {
    name: "createLabelCreator",
    reason: "Localization заменен на language",
  },
  {
    name: "createLabelsCreator",
    reason: "Localization заменен на language",
  },
  {
    name: "formatValue",
    reason: "Localization заменен на language",
  },
  {
    name: "getFormattedSegments",
    reason: "Localization заменен на language",
  },
  {
    name: "getFormattedDurationByRule",
    reason: "Localization заменен на language",
  },
  {
    name: "getFormattedValue",
    reason: "Localization заменен на language",
  },
  {
    name: "getFormattedMonthByRule",
    reason: "Localization заменен на language",
  },
  {
    name: "getFormattedDayOfWeekByRule",
    reason: "Localization заменен на language",
  },
  {
    name: "getFormattingTemplateMonthFormatted",
    reason: "Localization заменен на language",
  },
  {
    name: "getFormattedDateTimeByTemplate",
    reason: "Localization заменен на language",
  },
  {
    name: "getFormattedMonthYearByTemplate",
    reason: "Localization заменен на language",
  },
  {
    name: "getFormattedQuarterAndYearByRule",
    reason: "Localization заменен на language",
  },
  {
    name: "ELegendPositionTypes",
    reason: "В оригинале нет экспорта (export)",
  },
  {
    name: "TSlicedDimension",
    reason: "Тут просто TODO коммент добавлен",
  },
  {
    name: "getWidgetElementLoadingAnimationStyle",
    reason: "Заменил типизацию, должно быть ок",
  },
  {
    name: "useGetYAxis",
    reason: "Добавил передачу theme={theme}",
  },
  {
    name: "useTableHeaderDecoration",
    reason: "Добавил передачу theme",
  },
  {
    name: "SvgTooltipComponent",
    reason: "Добавил передачу theme",
  },
  {
    name: "SvgTooltip",
    reason: "не сравниваемые сущности",
  },
  {
    name: "ISvgTooltipProps",
    reason: "Добавил передачу theme",
  },
  {
    name: "RangePickerLimitsComponent",
    reason:
      "Удалил из оригинала комментарий - todo: widgets - использовать prepareFormattingTemplate",
  },
  {
    name: "PortalInModal",
    reason: "Добавил передачу theme",
  },
  {
    name: "IPortalInModalProps",
    reason: "Добавил передачу theme",
  },
  {
    name: "MaxTagsPlaceholderComponent",
    reason: "",
  },
  {
    name: "MaxTagsPlaceholder",
    reason: "Сущность для memo",
  },
  {
    name: "MarkdownMeasures",
    reason:
      "Добавил globalContext, т.к. он будет приходить только из пропсов, а не из useContext",
  },
  {
    name: "IMarkdownMeasuresProps",
    reason:
      "Добавил globalContext, т.к. он будет приходить только из пропсов, а не из useContext",
  },
  {
    name: "TUseMarkdownMeasuresParams",
    reason: "Добавил language",
  },
  {
    name: "useMarkdownMeasures",
    reason: "Добавил language",
  },
  {
    name: "useMarkdownMeasuresMap",
    reason: "Добавил language",
  },
  {
    name: "MarkdownListItem",
    reason: "Сделал замену по примеру - React.Children -> Children",
  },
  {
    name: "HistogramContent",
    reason: "Добавил theme пропсом",
  },
  {
    name: "IHistogramContent",
    reason: "Добавил theme пропсом",
  },
  {
    name: "useGetXAxis",
    reason: "Добавил theme пропсом",
  },
  {
    name: "useGetYAxis",
    reason: "Добавил theme пропсом",
  },
  {
    name: "useSelected",
    reason: "Добавил theme пропсом",
  },
  {
    name: "GraphChartComponent",
    reason: "Добавил theme пропсом",
  },
  {
    name: "GraphChart",
    reason: "Не для проверки, просто обернут в memo",
  },
  {
    name: "IGraphChartProps",
    reason: "Добавил theme пропсом",
  },
  {
    name: "ViewBox",
    reason: "Не для проверки, просто присвоение",
  },
  {
    name: "IContentState",
    reason: "extends от переименованной сущности",
  },
  {
    name: "clampContentOverflow",
    reason: "extends от переименованной сущности",
  },
  {
    name: "clampInnerBox",
    reason: "extends от переименованной сущности",
  },
  {
    name: "placeInnerBoxInCenter",
    reason: "extends от переименованной сущности",
  },
  {
    name: "keepScalingOrigin",
    reason: "extends от переименованной сущности",
  },
  {
    name: "calcMovement",
    reason: "extends от переименованной сущности",
  },
  {
    name: "calcDistance",
    reason: "интерфейс от переименованной сущности в пропсах",
  },
  {
    name: "useMovedClickBlocker",
    reason: "интерфейс от переименованной сущности в пропсах",
  },
  {
    name: "useDragging",
    reason: "интерфейс от переименованной сущности в пропсах",
  },
  {
    name: "getMouseInnerCoordinates",
    reason: "интерфейс от переименованной сущности ",
  },
  {
    name: "VertexComponent",
    reason: "Добавлен theme",
  },
  {
    name: "Vertex",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "IVertexProps",
    reason: "Добавлен theme",
  },
  {
    name: "VertexRectComponent",
    reason: "Добавлен theme",
  },
  {
    name: "VertexRect",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "useVertexRectColors",
    reason: "Добавлен theme",
  },
  {
    name: "OverlayNumber",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "GraphLayout",
    reason: "Добавлен theme",
  },
  {
    name: "Edges",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "EdgeLine",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "EdgeLabel",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "Substrate",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "AlignedText",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "Text",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "LegendContent",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "LegendItem",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "ILegendItemProps",
    reason: "Добавлен theme",
  },
  {
    name: "CustomizedYTitleComponent",
    reason: "Добавлен theme",
  },
  {
    name: "ICustomizedYTitleProps",
    reason: "Добавлен theme",
  },
  {
    name: "CustomizedYTickComponent",
    reason: "Добавлен theme",
  },
  {
    name: "IYAxisTickProps",
    reason: "Добавлен theme",
  },
  {
    name: "CustomizedXTitleComponent",
    reason: "Добавлен theme",
  },
  {
    name: "ICustomizedXTitleProps",
    reason: "Добавлен theme",
  },
  {
    name: "CustomizedXTickComponent",
    reason: "Добавлен theme",
  },
  {
    name: "IXAxisTickProps",
    reason: "Добавлен theme",
  },
  {
    name: "CustomCursorComponent",
    reason: "Добавлен theme",
  },
  {
    name: "CustomCursor",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "ICustomCursorProps",
    reason: "Добавлен theme",
  },
  {
    name: "ChartTooltipContentComponent",
    reason: "Добавлен theme",
  },
  {
    name: "IChartTooltipContentProps",
    reason: "Добавлен theme",
  },
  {
    name: "ChartTooltipComponent",
    reason: "Добавлен theme",
  },
  {
    name: "ChartTooltip",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "IChartTooltipProps",
    reason: "Добавлен theme",
  },
  {
    name: "ChartLegendContentComponent",
    reason: "Добавлен theme",
  },
  {
    name: "ChartLegendContent",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "IChartLegendContent",
    reason: "Добавлен theme",
  },
  {
    name: "ChartLegend",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "ChartDot",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "CartesianLabelsSubstrateComponent",
    reason: "Добавлен theme",
  },
  {
    name: "CartesianLabelsSubstrate",
    reason: "не для сравнения, просто обернут в memo",
  },
  {
    name: "ICartesianLabelsSubstrate",
    reason: "Добавлен theme",
  },
  {
    name: "IYAxis",
    reason: "В оригинале нет export",
  },
];

module.exports = EXPECTED_MISMATCHED_LIST;
