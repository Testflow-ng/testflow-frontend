import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PassageBlock from './PassageBlock.jsx';

describe('PassageBlock', () => {
  it('renders nothing for a plain question', () => {
    const { container } = render(<PassageBlock />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows passage text, passage picture and stem picture', () => {
    render(
      <PassageBlock
        passageText="Read the passage carefully."
        passageImageUrl="https://cdn.example/passage.png"
        stemImageUrl="https://cdn.example/stem.png"
      />,
    );
    expect(screen.getByText('Passage')).toBeInTheDocument();
    expect(screen.getByText(/Read the passage carefully/)).toBeInTheDocument();
    expect(screen.getByAltText('Passage picture')).toHaveAttribute(
      'src',
      'https://cdn.example/passage.png',
    );
    expect(screen.getByAltText('Picture for this question')).toHaveAttribute(
      'src',
      'https://cdn.example/stem.png',
    );
  });
});
