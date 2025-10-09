import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Input, FormField, SearchInput } from '../input';

describe('Input Component', () => {
  test('renders input correctly', () => {
    render(<Input placeholder="Test input" />);
    expect(screen.getByPlaceholderText('Test input')).toBeInTheDocument();
  });

  test('shows error state correctly', () => {
    render(<Input error="This field is required" />);
    
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('This field is required');
  });

  test('renders with icon', () => {
    const TestIcon = () => <span data-testid="test-icon">Icon</span>;
    render(<Input icon={<TestIcon />} />);
    
    expect(screen.getByTestId('test-icon')).toBeInTheDocument();
  });

  test('handles input changes', () => {
    const handleChange = jest.fn();
    render(<Input onChange={handleChange} />);
    
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'test value' } });
    
    expect(handleChange).toHaveBeenCalled();
  });

  test('applies variant classes correctly', () => {
    const TestIcon = () => <span data-testid="search-icon">🔍</span>;
    render(<Input variant="search" icon={<TestIcon />} />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('pl-10');
    expect(screen.getByTestId('search-icon')).toBeInTheDocument();
  });
});

describe('FormField Component', () => {
  test('renders label and input correctly', () => {
    render(
      <FormField label="Email" required>
        <Input type="email" />
      </FormField>
    );
    
    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.getByText('*')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  test('shows error message', () => {
    render(
      <FormField label="Email" error="Invalid email">
        <Input type="email" />
      </FormField>
    );
    
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email');
  });

  test('associates label with input correctly', () => {
    render(
      <FormField label="Email">
        <Input type="email" />
      </FormField>
    );
    
    const input = screen.getByRole('textbox');
    const label = screen.getByText('Email');
    expect(label).toHaveAttribute('for', input.id);
  });
});

describe('SearchInput Component', () => {
  test('renders search input with icon', () => {
    render(<SearchInput placeholder="Search..." />);
    
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
  });

  test('debounces search calls', async () => {
    const onSearch = jest.fn();
    render(<SearchInput onSearch={onSearch} debounceMs={100} />);
    
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'test' } });
    
    // Should not call immediately
    expect(onSearch).not.toHaveBeenCalled();
    
    // Should call after debounce delay
    await waitFor(() => {
      expect(onSearch).toHaveBeenCalledWith('test');
    }, { timeout: 200 });
  });

  test('has proper accessibility attributes', () => {
    render(<SearchInput />);
    
    const input = screen.getByRole('searchbox');
    expect(input).toHaveAttribute('aria-label', 'Search');
  });

  test('accepts custom aria-label', () => {
    render(<SearchInput aria-label="Search employees" />);
    
    const input = screen.getByRole('searchbox');
    expect(input).toHaveAttribute('aria-label', 'Search employees');
  });
});