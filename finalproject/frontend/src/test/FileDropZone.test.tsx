/**
 * FileDropZone tests — US-021 (click-to-browse) and US-023 (drag-and-drop)
 */
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import FileDropZone from '../components/attachments/FileDropZone';

function makeFile(name: string, size = 1000): File {
  return new File([new Uint8Array(size)], name, { type: 'application/pdf' });
}

describe('FileDropZone — US-021', () => {
  it('renders the upload area with browse prompt', () => {
    render(<FileDropZone files={[]} onChange={() => {}} />);
    expect(screen.getByText(/click to browse/i)).toBeInTheDocument();
    expect(screen.getByText(/png, jpg, pdf, docx/i)).toBeInTheDocument();
  });

  it('calls onChange when files are selected via input', async () => {
    const handleChange = vi.fn();
    render(<FileDropZone files={[]} onChange={handleChange} />);
    const input = screen.getByTestId('file-input');
    const file = makeFile('test.pdf');
    await userEvent.upload(input, file);
    expect(handleChange).toHaveBeenCalledWith([file]);
  });

  it('shows selected file in the list', () => {
    const file = makeFile('report.pdf', 2048);
    render(<FileDropZone files={[file]} onChange={() => {}} />);
    expect(screen.getByText(/report\.pdf/)).toBeInTheDocument();
    expect(screen.getByText(/2\.0 KB/)).toBeInTheDocument();
  });

  it('calls onChange without the removed file when ✕ is clicked', async () => {
    const file1 = makeFile('a.pdf');
    const file2 = makeFile('b.pdf');
    const handleChange = vi.fn();
    render(<FileDropZone files={[file1, file2]} onChange={handleChange} />);
    const removeBtn = screen.getAllByRole('button', { name: /remove/i })[0];
    await userEvent.click(removeBtn);
    expect(handleChange).toHaveBeenCalledWith([file2]);
  });

  it('shows max-file error when adding beyond 5', async () => {
    const existing = Array.from({ length: 5 }, (_, i) => makeFile(`f${i}.pdf`));
    const handleChange = vi.fn();
    render(<FileDropZone files={existing} onChange={handleChange} />);
    const input = screen.getByTestId('file-input');
    const extra = makeFile('extra.pdf');
    await userEvent.upload(input, extra);
    expect(screen.getByRole('alert')).toHaveTextContent(/maximum 5 files/i);
    expect(handleChange).not.toHaveBeenCalled();
  });
});

describe('FileDropZone — US-023 drag-and-drop', () => {
  it('applies active class on dragEnter', () => {
    render(<FileDropZone files={[]} onChange={() => {}} />);
    const zone = screen.getByRole('button', { name: /file upload area/i });
    fireEvent.dragEnter(zone, { dataTransfer: { files: [] } });
    expect(zone.className).toMatch(/border-primary-500/);
  });

  it('removes active class on dragLeave when leaving the zone', () => {
    render(<FileDropZone files={[]} onChange={() => {}} />);
    const zone = screen.getByRole('button', { name: /file upload area/i });
    fireEvent.dragEnter(zone, { dataTransfer: { files: [] } });
    fireEvent.dragLeave(zone, { relatedTarget: document.body });
    expect(zone.className).not.toMatch(/border-primary-500/);
  });

  it('calls onChange on drop with dropped files', () => {
    const handleChange = vi.fn();
    render(<FileDropZone files={[]} onChange={handleChange} />);
    const zone = screen.getByRole('button', { name: /file upload area/i });
    const file = makeFile('dropped.pdf');
    fireEvent.drop(zone, { dataTransfer: { files: [file] } });
    expect(handleChange).toHaveBeenCalledWith([file]);
  });

  it('shows max-file message when dropping with 5 files already selected — US-023 AC-3', () => {
    const existing = Array.from({ length: 5 }, (_, i) => makeFile(`f${i}.pdf`));
    render(<FileDropZone files={existing} onChange={() => {}} />);
    const zone = screen.getByRole('button', { name: /file upload area/i });
    const extra = makeFile('extra.pdf');
    fireEvent.drop(zone, { dataTransfer: { files: [extra] } });
    expect(screen.getByRole('alert')).toHaveTextContent(/maximum 5 files already selected/i);
  });
});
