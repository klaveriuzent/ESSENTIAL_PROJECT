import { useContext } from 'react';
import { ConfigContext } from './context.js';
import { mergeProps } from '@klaveriuzent/essential-ui-core/slots.js';

// merging and part helpers live in the core package (shared by every framework layer)
export { mergeProps, slots } from '@klaveriuzent/essential-ui-core/slots.js';

/** The component's props with the nearest ConfigProvider `components[name]` preset under them. */
export function useComponentProps(name, props) {
  const preset = useContext(ConfigContext).components?.[name];
  return preset ? mergeProps(preset, props) : props;
}

