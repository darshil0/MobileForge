import JSZip from 'jszip';
import type { GeneratedFile } from '../framework/types';

export async function downloadFrameworkZip(artifactId: string, files: GeneratedFile[]): Promise<void> {
  const zip = new JSZip();
  for (const file of files) {
    zip.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${artifactId || 'mobile-qa-framework'}.zip`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
