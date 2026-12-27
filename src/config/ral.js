// Mean sRGB of central swatches in https://pulver.com.tr/wp-content/uploads/2021/01/Matt.pdf (9005: 09010.09005). Screen preview only.
export const ral = {
  '9016': '#CDD0D5', '1013': '#C7C4BF', '8014': '#4D3A35',
  '8019': '#38363B', '9005': '#222529', '7016': '#29333D'
};
export const ralColors = ['9016','1013','8014','8019','9005','7016'].map(code => ({
  code, hex: ral[code],
  text: ['9016','1013'].includes(code) ? '#24302D' : '#FFFFFF',
  border: ['9016','1013'].includes(code) ? '#0000001A' : '#FFFFFF26'
}));
