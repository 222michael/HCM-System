import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Card, KPICard } from '../card';

describe('Card Component', () => {
  test('renders card with children', () => {
    render(
      <Card>
        <div>Card content</div>
      </Card>
    );
    
    expect(screen.getByText('Card content')).toBeInTheDocument();
  });

  test('applies variant classes correctly', () => {
    render(<Card variant="glass" data-testid="card">Glass Card</Card>);
    
    const card = screen.getByTestId('card');
    expect(card).toHaveClass('backdrop-blur-xl');
  });

  test('applies hover effects correctly', () => {
    render(<Card hover="lift" data-testid="card">Hover Card</Card>);
    
    const card = screen.getByTestId('card');
    expect(card).toHaveClass('hover:shadow-card-hover', 'hover:-translate-y-1');
  });
});

describe('KPICard Component', () => {
  const mockProps = {
    icon: <span data-testid="test-icon">📊</span>,
    value: '150',
    label: 'Total Sales',
    color: 'blue' as const
  };

  test('renders KPI card with all elements', () => {
    render(<KPICard {...mockProps} />);
    
    expect(screen.getByTestId('test-icon')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText('Total Sales')).toBeInTheDocument();
  });

  test('displays trend indicator when provided', () => {
    render(<KPICard {...mockProps} trend={15} />);
    
    expect(screen.getByText('+15%')).toBeInTheDocument();
  });

  test('displays negative trend correctly', () => {
    render(<KPICard {...mockProps} trend={-5} />);
    
    expect(screen.getByText('-5%')).toBeInTheDocument();
  });

  test('handles click events when onClick is provided', () => {
    const handleClick = jest.fn();
    render(<KPICard {...mockProps} onClick={handleClick} />);
    
    const card = screen.getByRole('button');
    fireEvent.click(card);
    
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  test('supports keyboard navigation when clickable', () => {
    const handleClick = jest.fn();
    render(<KPICard {...mockProps} onClick={handleClick} />);
    
    const card = screen.getByRole('button');
    
    // Test Enter key
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(handleClick).toHaveBeenCalledTimes(1);
    
    // Test Space key
    fireEvent.keyDown(card, { key: ' ' });
    expect(handleClick).toHaveBeenCalledTimes(2);
  });

  test('has proper accessibility attributes when clickable', () => {
    const handleClick = jest.fn();
    render(<KPICard {...mockProps} onClick={handleClick} trend={10} />);
    
    const card = screen.getByRole('button');
    expect(card).toHaveAttribute('tabindex', '0');
    expect(card).toHaveAttribute('aria-label', 'Total Sales: 150. Trend: increased by 10%');
  });

  test('does not have button role when not clickable', () => {
    render(<KPICard {...mockProps} />);
    
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('applies color theme correctly', () => {
    render(<KPICard {...mockProps} color="purple" data-testid="kpi-card" />);
    
    // Icon should have purple color class
    const card = screen.getByTestId('kpi-card');
    expect(card.querySelector('[aria-hidden="true"]')).toHaveClass('text-purple-600');
  });

  test('has proper ARIA hidden attributes for decorative elements', () => {
    render(<KPICard {...mockProps} trend={5} />);
    
    // Icon should be hidden from screen readers
    expect(screen.getByTestId('test-icon').parentElement).toHaveAttribute('aria-hidden', 'true');
    
    // Value and label should be hidden (accessible via aria-label)
    expect(screen.getByText('150')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Total Sales')).toHaveAttribute('aria-hidden', 'true');
  });

  test('forwards ref correctly', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<KPICard {...mockProps} ref={ref} />);
    
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });
});