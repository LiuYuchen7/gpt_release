// Example only. Import in registry.js if needed.
export const release = {
  id: 'release',
  label: '发版阻塞',
  run: ({text}) => /卡在发版|发版阻塞|版本待签字/u.test(text)
};
