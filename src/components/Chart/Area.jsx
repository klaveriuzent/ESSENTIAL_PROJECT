import Line from './Line.jsx';

/**
 * Area chart: a Line with the space below it filled.
 * With colorField, `stack` piles the series up so the top edge shows the total.
 *
 * Takes every Line prop (data, xField, yField, colorField, smooth, point, height, color, legend,
 * meta, yAxis, loading) plus:
 * @param {boolean} stack          stack the series; missing values count as 0
 * @param {number} areaOpacity     fill opacity, default 0.2 stacked / 0.12 otherwise
 */
export default function Area({ 'aria-label': ariaLabel = 'Area chart', ...props }) {
  return <Line {...props} area aria-label={ariaLabel} />;
}
