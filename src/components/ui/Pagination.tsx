import { useId } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import "./Pagination.css";

interface Props {
  page: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  disabled?: boolean;
}

export default function Pagination({ page, pageSize, totalElements, totalPages, onPageChange, onPageSizeChange, disabled = false }: Props) {
  const sizeId = useId();
  const pages = [...new Set([0, page - 1, page, page + 1, totalPages - 1])].filter(value => value >= 0 && value < totalPages).sort((a, b) => a - b);
  const start = totalElements === 0 ? 0 : page * pageSize + 1;
  return <nav className="pagination" aria-label="Phân trang">
    <div className="pagination__summary">
      <p aria-live="polite">Hiển thị {start}–{Math.min((page + 1) * pageSize, totalElements)} / {totalElements} kết quả</p>
      {onPageSizeChange && <label htmlFor={sizeId}>Số mục mỗi trang<select id={sizeId} value={pageSize} disabled={disabled} onChange={event => onPageSizeChange(Number(event.target.value))}>
        {[12, 24, 48].map(size => <option value={size} key={size}>{size}</option>)}
      </select></label>}
    </div>
    <div className="pagination__controls">
      <button type="button" disabled={disabled || page === 0 || totalPages === 0} onClick={() => onPageChange(page - 1)}><FiChevronLeft size={16} />Trước</button>
      <div className="pagination__pages">{pages.map((value, index) => <span key={value}>
        {index > 0 && value - pages[index - 1] > 1 && <span className="pagination__ellipsis" aria-hidden="true">…</span>}
        <button type="button" aria-label={`Trang ${value + 1}`} aria-current={value === page ? "page" : undefined} disabled={disabled || value === page}
          onClick={() => onPageChange(value)}>{value + 1}</button>
      </span>)}</div>
      <span className="pagination__position">Trang {totalPages === 0 ? 0 : page + 1} / {totalPages}</span>
      <button type="button" disabled={disabled || page >= totalPages - 1} onClick={() => onPageChange(page + 1)}>Sau<FiChevronRight size={16} /></button>
    </div>
  </nav>;
}
