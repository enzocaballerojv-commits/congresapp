'use client';
import { useState } from 'react';
import { Download, Upload, FileSpreadsheet, CheckCircle, AlertTriangle, X } from 'lucide-react';
import { useAppStore } from '@/store/app.store';
import { useDisertantes, useAuspiciantes, useCobros, useLogistica } from '@/hooks/useData';
import { Button, Card, EmptyState, Spinner, Badge } from '@/components/ui';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

// SheetJS via CDN - loaded dynamically
declare const XLSX: any;

async function loadXLSX() {
  if (typeof window === 'undefined') return null;
  if ((window as any).XLSX) return (window as any).XLSX;
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
    script.onload = () => resolve((window as any).XLSX);
    document.head.appendChild(script);
  });
}

interface ImportError { fila: number; campo: string; mensaje: string; }
interface ImportPreview { validas: any[]; errores: ImportError[]; }

export default function ExcelModule() {
  const { selectedCongress } = useAppStore();
  const { data: disertantes } = useDisertantes(selectedCongress?.id);
  const { data: auspiciantes, create: createAuspiciante } = useAuspiciantes(selectedCongress?.id);
  const { data: cobros } = useCobros(selectedCongress?.id);
  const { data: logistica } = useLogistica(selectedCongress?.id);
  const [exporting, setExporting] = useState('');
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [importModule, setImportModule] = useState('');

  if (!selectedCongress) return (
    <EmptyState icon="🏛️" title="Seleccioná un congreso" />
  );

  // ── EXPORTAR ─────────────────────────────────────────────
  const exportAll = async () => {
    setExporting('todo');
    const XLSX = await loadXLSX();
    if (!XLSX) { toast.error('Error cargando librería Excel'); setExporting(''); return; }

    const wb = XLSX.utils.book_new();

    // Hoja resumen
    const resumen = [
      ['RESUMEN DEL CONGRESO', ''],
      ['Congreso', selectedCongress.nombre],
      ['Fecha de exportación', format(new Date(), 'dd/MM/yyyy HH:mm')],
      ['', ''],
      ['MÉTRICAS', ''],
      ['Total disertantes', disertantes.length],
      ['Disertantes confirmados', disertantes.filter(d => d.estado === 'confirmado').length],
      ['Total auspiciantes', auspiciantes.length],
      ['Auspiciantes confirmados', auspiciantes.filter(a => ['confirmado','facturado','pagado'].includes(a.estado)).length],
      ['Monto total facturado (USD)', auspiciantes.reduce((s,a) => s + (a.monto_usd||0), 0)],
      ['Total cobros', cobros.length],
      ['Monto cobrado (USD)', cobros.filter(c => c.estado === 'pagado').reduce((s,c) => s + c.monto_usd, 0)],
      ['Ítems logística pendientes', logistica.filter(l => l.estado === 'pendiente').length],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(resumen), 'Resumen');

    // Hoja disertantes
    const disData = disertantes.map(d => ({
      'Nombre': d.nombre,
      'Apellido': d.apellido,
      'País': d.pais || '',
      'Especialidad': d.especialidad || '',
      'Email': d.email || '',
      'Teléfono': d.telefono || '',
      'Estado': d.estado,
      'Becado': d.becado ? 'Sí' : 'No',
      'Quién cubre': d.quien_cubre || '',
      'Notas': d.notas || '',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(disData.length ? disData : [{}]), 'Disertantes');

    // Hoja auspiciantes
    const ausData = auspiciantes.map(a => ({
      'Empresa': a.empresa,
      'Tipo': a.tipo || '',
      'Categoría': a.categoria || '',
      'Encargado': a.encargado_nombre || '',
      'Email': a.encargado_email || '',
      'Teléfono': a.encargado_telefono || '',
      'Estado': a.estado,
      'Nro. Stand': a.nro_stand || '',
      'Monto USD': a.monto_usd || 0,
      'Simposio': a.tiene_simposio ? 'Sí' : 'No',
      'Becas': a.becas_cantidad || 0,
      'Notas': a.notas || '',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ausData.length ? ausData : [{}]), 'Auspiciantes');

    // Hoja cobros
    const cobrosData = cobros.map(c => ({
      'Empresa': (c.auspiciante as any)?.empresa || '',
      'Concepto': c.concepto,
      'Monto USD': c.monto_usd,
      'Estado': c.estado,
      'Nro. Factura': c.numero_factura || '',
      'Fecha Factura': c.fecha_factura || '',
      'Fecha Pago': c.fecha_pago || '',
      'Notas': c.notas || '',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cobrosData.length ? cobrosData : [{}]), 'Cobros');

    // Hoja logística
    const logData = logistica.map(l => ({
      'Disertante': l.disertante ? `${(l.disertante as any).nombre} ${(l.disertante as any).apellido}` : '',
      'Tipo': l.tipo,
      'Descripción': l.descripcion || '',
      'Proveedor': l.proveedor || '',
      'Responsable': l.responsable || '',
      'Estado': l.estado,
      'Fecha requerida': l.fecha_requerida || '',
      'Costo estimado USD': l.costo_estimado || 0,
      'Notas': l.notas || '',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(logData.length ? logData : [{}]), 'Logística');

    const filename = `${selectedCongress.nombre.replace(/\s+/g, '_')}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
    XLSX.writeFile(wb, filename);
    toast.success('Excel exportado correctamente');
    setExporting('');
  };

  const exportSingle = async (modulo: string) => {
    setExporting(modulo);
    const XLSX = await loadXLSX();
    if (!XLSX) { toast.error('Error'); setExporting(''); return; }
    const wb = XLSX.utils.book_new();
    let data: any[] = [];
    let sheetName = modulo;

    if (modulo === 'disertantes') {
      data = disertantes.map(d => ({ Nombre: d.nombre, Apellido: d.apellido, País: d.pais||'', Especialidad: d.especialidad||'', Email: d.email||'', Teléfono: d.telefono||'', Estado: d.estado, Becado: d.becado?'Sí':'No', 'Quién cubre': d.quien_cubre||'', Notas: d.notas||'' }));
    } else if (modulo === 'auspiciantes') {
      data = auspiciantes.map(a => ({ Empresa: a.empresa, Tipo: a.tipo||'', Categoría: a.categoria||'', Encargado: a.encargado_nombre||'', Email: a.encargado_email||'', Teléfono: a.encargado_telefono||'', Estado: a.estado, 'Nro. Stand': a.nro_stand||'', 'Monto USD': a.monto_usd||0, Simposio: a.tiene_simposio?'Sí':'No', Becas: a.becas_cantidad||0, Notas: a.notas||'' }));
    } else if (modulo === 'cobros') {
      data = cobros.map(c => ({ Empresa: (c.auspiciante as any)?.empresa||'', Concepto: c.concepto, 'Monto USD': c.monto_usd, Estado: c.estado, 'Nro. Factura': c.numero_factura||'', 'Fecha Factura': c.fecha_factura||'', 'Fecha Pago': c.fecha_pago||'', Notas: c.notas||'' }));
    } else if (modulo === 'logistica') {
      data = logistica.map(l => ({ Disertante: l.disertante?`${(l.disertante as any).nombre} ${(l.disertante as any).apellido}`:'', Tipo: l.tipo, Descripción: l.descripcion||'', Proveedor: l.proveedor||'', Responsable: l.responsable||'', Estado: l.estado, 'Fecha requerida': l.fecha_requerida||'', 'Costo estimado': l.costo_estimado||0, Notas: l.notas||'' }));
    }

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.length ? data : [{}]), sheetName);
    const filename = `${modulo}_${selectedCongress.nombre.replace(/\s+/g, '_')}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
    XLSX.writeFile(wb, filename);
    toast.success(`${modulo} exportado`);
    setExporting('');
  };

  // ── PLANTILLA ────────────────────────────────────────────
  const downloadTemplate = async (modulo: string) => {
    const XLSX = await loadXLSX();
    if (!XLSX) return;
    const wb = XLSX.utils.book_new();
    const templates: Record<string, string[]> = {
      disertantes: ['Nombre*','Apellido*','País','Especialidad','Email','Teléfono','Estado','Becado (Sí/No)','Quién cubre (JV/Sociedad/Auspiciante)','Notas'],
      auspiciantes: ['Empresa*','Tipo (Médico/No médico)','Categoría (Diamante/Oro/Bronce)','Encargado','Email','Teléfono','Estado','Nro. Stand','Monto USD','Simposio (Sí/No)','Becas','Notas'],
    };
    const headers = templates[modulo] || [];
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    XLSX.utils.book_append_sheet(wb, ws, modulo);
    XLSX.writeFile(wb, `plantilla_${modulo}.xlsx`);
    toast.success('Plantilla descargada');
  };

  // ── IMPORTAR ─────────────────────────────────────────────
  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>, modulo: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportModule(modulo);

    const XLSX = await loadXLSX();
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows: any[] = XLSX.utils.sheet_to_json(sheet);

        const errores: ImportError[] = [];
        const validas: any[] = [];

        rows.forEach((row, idx) => {
          const fila = idx + 2;
          if (modulo === 'disertantes') {
            if (!row['Nombre*'] && !row['Nombre']) { errores.push({ fila, campo: 'Nombre', mensaje: 'Campo requerido' }); return; }
            if (!row['Apellido*'] && !row['Apellido']) { errores.push({ fila, campo: 'Apellido', mensaje: 'Campo requerido' }); return; }
            validas.push({
              nombre: row['Nombre*'] || row['Nombre'],
              apellido: row['Apellido*'] || row['Apellido'],
              pais: row['País'] || '',
              especialidad: row['Especialidad'] || '',
              email: row['Email'] || '',
              telefono: row['Teléfono'] || '',
              estado: 'invitado',
              becado: (row['Becado (Sí/No)'] || row['Becado'] || '').toLowerCase() === 'sí',
              quien_cubre: row['Quién cubre (JV/Sociedad/Auspiciante)'] || row['Quién cubre'] || null,
              notas: row['Notas'] || '',
              congreso_id: selectedCongress.id,
            });
          } else if (modulo === 'auspiciantes') {
            if (!row['Empresa*'] && !row['Empresa']) { errores.push({ fila, campo: 'Empresa', mensaje: 'Campo requerido' }); return; }
            validas.push({
              empresa: row['Empresa*'] || row['Empresa'],
              tipo: row['Tipo (Médico/No médico)'] || row['Tipo'] || 'Médico',
              categoria: row['Categoría (Diamante/Oro/Bronce)'] || row['Categoría'] || null,
              encargado_nombre: row['Encargado'] || '',
              encargado_email: row['Email'] || '',
              encargado_telefono: row['Teléfono'] || '',
              estado: 'invitacion_enviada',
              nro_stand: parseInt(row['Nro. Stand']) || null,
              monto_usd: parseFloat(row['Monto USD']) || null,
              tiene_simposio: (row['Simposio (Sí/No)'] || '').toLowerCase() === 'sí',
              becas_cantidad: parseInt(row['Becas']) || 0,
              notas: row['Notas'] || '',
              congreso_id: selectedCongress.id,
            });
          }
        });

        setPreview({ validas, errores });
      } catch (err) {
        toast.error('Error al leer el archivo. Verificá que sea un .xlsx válido.');
      }
      setImporting(false);
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const confirmImport = async () => {
    if (!preview?.validas.length) return;
    setImporting(true);
    let ok = 0;
    for (const row of preview.validas) {
      const { data: _d, ...rest } = row as any;
      if (importModule === 'auspiciantes') {
        await createAuspiciante(row);
        ok++;
      }
    }
    toast.success(`${ok} registros importados correctamente`);
    setPreview(null);
    setImporting(false);
  };

  const MODULES = [
    { id: 'disertantes', label: 'Disertantes', icon: '👤', count: disertantes.length, canImport: true },
    { id: 'auspiciantes', label: 'Auspiciantes', icon: '🤝', count: auspiciantes.length, canImport: true },
    { id: 'cobros', label: 'Cobros', icon: '💰', count: cobros.length, canImport: false },
    { id: 'logistica', label: 'Logística', icon: '✈️', count: logistica.length, canImport: false },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Excel — Exportación e Importación</h1>
          <p className="text-sm text-gray-500 mt-0.5">{selectedCongress.nombre}</p>
        </div>
        <Button variant="primary" icon={<Download className="w-4 h-4" />} onClick={exportAll} loading={exporting === 'todo'}>
          Exportar todo (.xlsx)
        </Button>
      </div>

      {/* Por módulo */}
      <div className="grid grid-cols-2 gap-5">
        {MODULES.map(mod => (
          <Card key={mod.id} className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{mod.icon}</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{mod.label}</p>
                  <p className="text-xs text-gray-400">{mod.count} registros</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {/* Exportar */}
              <Button variant="secondary" className="w-full justify-center" size="sm"
                icon={<Download className="w-3.5 h-3.5" />}
                loading={exporting === mod.id}
                onClick={() => exportSingle(mod.id)}>
                Exportar {mod.label}
              </Button>

              {/* Importar */}
              {mod.canImport && (
                <div className="space-y-1.5">
                  <button
                    onClick={() => downloadTemplate(mod.id)}
                    className="w-full text-xs text-indigo-600 hover:text-indigo-800 py-1 flex items-center justify-center gap-1 transition-colors">
                    <FileSpreadsheet className="w-3 h-3" /> Descargar plantilla
                  </button>
                  <label className="w-full cursor-pointer">
                    <div className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border-2 border-dashed border-gray-200 rounded-lg hover:border-indigo-400 hover:bg-indigo-50 transition-colors text-gray-500 hover:text-indigo-600">
                      <Upload className="w-3.5 h-3.5" />
                      Importar desde Excel
                    </div>
                    <input type="file" accept=".xlsx,.xls" className="hidden"
                      onChange={(e) => handleFileImport(e, mod.id)} />
                  </label>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Instrucciones */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">📋 Cómo importar datos desde Excel</h3>
        <ol className="space-y-2 text-sm text-gray-600">
          <li className="flex items-start gap-2"><span className="bg-indigo-100 text-indigo-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">1</span>Descargá la plantilla del módulo que querés importar</li>
          <li className="flex items-start gap-2"><span className="bg-indigo-100 text-indigo-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">2</span>Completá los datos en Excel respetando los nombres de columnas (las que tienen * son obligatorias)</li>
          <li className="flex items-start gap-2"><span className="bg-indigo-100 text-indigo-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">3</span>Guardá el archivo como .xlsx y subilo usando el botón "Importar desde Excel"</li>
          <li className="flex items-start gap-2"><span className="bg-indigo-100 text-indigo-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">4</span>El sistema validará los datos y te mostrará errores antes de confirmar la importación</li>
        </ol>
      </Card>

      {/* Modal de preview de importación */}
      {preview && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/30" onClick={() => setPreview(null)} />
            <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h2 className="text-base font-semibold text-gray-900">Vista previa de importación</h2>
                <button onClick={() => setPreview(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="px-6 py-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-green-50 rounded-xl p-4 text-center">
                    <CheckCircle className="w-6 h-6 text-green-500 mx-auto mb-1" />
                    <p className="text-2xl font-bold text-green-700">{preview.validas.length}</p>
                    <p className="text-xs text-green-600">Registros válidos</p>
                  </div>
                  <div className={`${preview.errores.length > 0 ? 'bg-red-50' : 'bg-gray-50'} rounded-xl p-4 text-center`}>
                    <AlertTriangle className={`w-6 h-6 mx-auto mb-1 ${preview.errores.length > 0 ? 'text-red-500' : 'text-gray-300'}`} />
                    <p className={`text-2xl font-bold ${preview.errores.length > 0 ? 'text-red-700' : 'text-gray-400'}`}>{preview.errores.length}</p>
                    <p className={`text-xs ${preview.errores.length > 0 ? 'text-red-600' : 'text-gray-400'}`}>Con errores</p>
                  </div>
                </div>

                {preview.errores.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-2">Filas con errores (no se importarán):</p>
                    <div className="bg-red-50 rounded-lg p-3 max-h-36 overflow-y-auto space-y-1">
                      {preview.errores.map((e, i) => (
                        <p key={i} className="text-xs text-red-700">
                          Fila {e.fila} — {e.campo}: {e.mensaje}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {preview.validas.length > 0 && (
                  <div className="bg-gray-50 rounded-lg p-3 max-h-48 overflow-y-auto">
                    <p className="text-xs font-semibold text-gray-600 mb-2">Registros que se importarán:</p>
                    {preview.validas.slice(0, 5).map((r, i) => (
                      <div key={i} className="text-xs text-gray-600 py-1 border-b border-gray-100 last:border-0">
                        {importModule === 'disertantes' ? `${r.nombre} ${r.apellido} — ${r.especialidad || 'sin especialidad'}` : `${r.empresa} — ${r.categoria || 'sin categoría'}`}
                      </div>
                    ))}
                    {preview.validas.length > 5 && <p className="text-xs text-gray-400 mt-1">...y {preview.validas.length - 5} más</p>}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="secondary" onClick={() => setPreview(null)}>Cancelar</Button>
                  <Button variant="primary" loading={importing} onClick={confirmImport}
                    disabled={preview.validas.length === 0}>
                    Importar {preview.validas.length} registros
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
