import Line from './Line.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';

/**
 * Area chart: a Line with the space below it filled.
 * With colorField, `stack` piles the series up so the top edge shows the total.
 *
 * Takes every Line prop (data, xField, yField, colorField, smooth, point, height, color, legend,
 * meta, yAxis, loading) plus:
 * @param {boolean} stack          stack the series; missing values count as 0
 * @param {number} areaOpacity     fill opacity, default 0.2 stacked / 0.12 otherwise
 * Defaults can come from <ConfigProvider components={{ Area: {...} }}> (a Line preset applies too).
 */
export default function Area(props) {
  const { 'aria-label': ariaLabel = 'Area chart', ...rest } = useComponentProps('Area', props);
  return <Line {...rest} area aria-label={ariaLabel} />;
}
