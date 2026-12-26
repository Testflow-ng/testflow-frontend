import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import BookPublishToggle from './BookPublishToggle.jsx';

describe('BookPublishToggle', () => {
  it('shows draft state and publishes on toggle', () => {
    const onToggle = vi.fn();
    const book = { id: 'book-1', title: 'MTH201 LEC 3', published: false };
    render(<BookPublishToggle book={book} onToggle={onToggle} />);

    expect(screen.getByText('Draft')).toBeInTheDocument();
    const toggle = screen.getByRole('switch', { name: 'Publish MTH201 LEC 3' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledWith(book, true);
  });

  it('shows published state, unpublishes, and disables while pending', () => {
    const onToggle = vi.fn();
    const book = { id: 'book-2', title: 'diff2', published: true };
    const { rerender } = render(<BookPublishToggle book={book} onToggle={onToggle} />);

    expect(screen.getByText('Published')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Unpublish diff2' }));
    expect(onToggle).toHaveBeenCalledWith(book, false);

    rerender(<BookPublishToggle book={book} pending onToggle={onToggle} />);
    expect(screen.getByRole('switch', { name: 'Unpublish diff2' })).toBeDisabled();
  });
});
