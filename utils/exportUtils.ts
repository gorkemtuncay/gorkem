
import { Dealer } from '../types';

export const exportToCSV = (dealers: Dealer[]) => {
  // BOM for Turkish character support in Excel
  const BOM = '\uFEFF';
  const headers = ['Bayi Adı', 'Şehir', 'İlçeler', 'Kayıt Tarihi', 'Notlar', 'Oluşturan Kullanıcı'];
  
  const rows = dealers.map(d => [
    d.name,
    d.city,
    d.selectedDistricts.join('; '),
    d.createdAt,
    d.notes || '',
    d.createdBy
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell.toString().replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `bayi_listesi_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportToJSON = (dealers: Dealer[]) => {
  const blob = new Blob([JSON.stringify(dealers, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `bayi_verisi_yedek.json`);
  link.click();
};
