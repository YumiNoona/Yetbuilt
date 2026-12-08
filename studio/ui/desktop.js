'use strict';
const invokeStudio = (command, args) => window.__TAURI__.core.invoke(command, args);
const YetbuiltStore = {
  save: project => invokeStudio('save_project', {project}),
  list: () => invokeStudio('list_projects'),
  open: id => invokeStudio('open_project', {id}),
  remove: id => invokeStudio('remove_project', {id})
};
