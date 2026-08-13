'use client';

import React, { useState, useRef, useEffect, useId } from 'react';
import { ChevronDown, Check, Search, X } from 'lucide-react';

export interface SelectOption<T = string> {
  value: T;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export type RawOption<T = string> = T | SelectOption<T>;

function normalizeOption<T extends string = string>(opt: RawOption<T>): SelectOption<T> {
  if (typeof opt === 'string') {
    return { value: opt as T, label: opt };
  }
  return opt as SelectOption<T>;
}

export interface SelectProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: RawOption<T>[];
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  searchable?: boolean;
  className?: string;
  triggerClassName?: string;
  panelClassName?: string;
  id?: string;
  required?: boolean;
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md';
}

export function Select<T extends string = string>({
  value,
  onChange,
  options,
  placeholder = 'Select option...',
  label,
  disabled = false,
  searchable,
  className = '',
  triggerClassName = '',
  panelClassName = '',
  id,
  required = false,
  variant = 'light',
  size = 'md',
}: SelectProps<T>) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const normalizedOptions = options.map(normalizeOption);

  // Auto-enable search if option list has more than 7 items unless explicitly disabled
  const isSearchable = searchable !== undefined ? searchable : normalizedOptions.length > 7;

  const filteredOptions = normalizedOptions.filter((opt) =>
    opt.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (opt.description && opt.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen && isSearchable) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
    if (!isOpen) {
      setSearchQuery('');
      setHighlightedIndex(-1);
    }
  }, [isOpen, isSearchable]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev < filteredOptions.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : filteredOptions.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
          const opt = filteredOptions[highlightedIndex];
          if (!opt.disabled) {
            onChange(opt.value);
            setIsOpen(false);
          }
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        break;
      case 'Tab':
        setIsOpen(false);
        break;
    }
  };

  const isDark = variant === 'dark';

  const triggerBase = isDark
    ? 'bg-slate-900/90 text-slate-100 border-slate-700/80 hover:border-slate-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
    : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-indigo-400 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/10 shadow-xs';

  const sizeStyles = size === 'sm' ? 'px-3 py-1.5 text-xs rounded-xl' : 'px-4 py-2.5 text-xs font-semibold rounded-xl';

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <label
          htmlFor={selectId}
          className={`block text-xs font-bold uppercase tracking-wider mb-2 ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Hidden native input for form compatibility */}
      <input
        type="hidden"
        id={selectId}
        value={value}
        required={required}
      />

      {/* Custom Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full border flex items-center justify-between gap-2 text-left transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${triggerBase} ${sizeStyles} ${
          isOpen ? (isDark ? 'border-cyan-500 ring-2 ring-cyan-500/20' : 'border-indigo-600 ring-2 ring-indigo-600/10 bg-white') : ''
        } ${triggerClassName}`}
      >
        <span className="truncate flex items-center gap-2">
          {selectedOption?.icon}
          <span className={!selectedOption ? (isDark ? 'text-slate-500' : 'text-slate-400 font-normal') : ''}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isDark ? 'text-slate-400' : 'text-slate-400'
          } ${isOpen ? 'rotate-180 text-indigo-600' : ''}`}
        />
      </button>

      {/* Dropdown Floating Panel */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 z-50 mt-1.5 rounded-2xl border shadow-xl overflow-hidden backdrop-blur-md animate-in fade-in-0 zoom-in-95 duration-100 ${
            isDark
              ? 'bg-slate-900/95 border-slate-700 text-slate-200 ring-1 ring-white/10'
              : 'bg-white/98 border-slate-200 text-slate-800 ring-1 ring-slate-900/5'
          } ${panelClassName}`}
          role="listbox"
        >
          {/* Search Box if Searchable */}
          {isSearchable && (
            <div className={`p-2 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setHighlightedIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Search options..."
                  className={`w-full pl-8 pr-7 py-1.5 text-xs rounded-xl border focus:outline-none transition ${
                    isDark
                      ? 'bg-slate-800/80 border-slate-700 text-slate-100 focus:border-cyan-500'
                      : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-600 focus:bg-white'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5 scrollbar-thin">
            {filteredOptions.length === 0 ? (
              <div className="py-4 px-3 text-center text-xs text-slate-400 font-medium">
                No matching options found
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <div
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      if (!opt.disabled) {
                        onChange(opt.value);
                        setIsOpen(false);
                      }
                    }}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`px-3 py-2 text-xs font-semibold rounded-xl flex items-center justify-between gap-2 cursor-pointer transition select-none ${
                      opt.disabled ? 'opacity-40 cursor-not-allowed' : ''
                    } ${
                      isSelected
                        ? isDark
                          ? 'bg-cyan-500/20 text-cyan-300 font-bold'
                          : 'bg-indigo-50 text-indigo-700 font-bold'
                        : isHighlighted
                        ? isDark
                          ? 'bg-slate-800 text-slate-100'
                          : 'bg-slate-100 text-slate-900'
                        : isDark
                        ? 'text-slate-300 hover:bg-slate-800'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {opt.icon}
                      <div>
                        <div className="truncate">{opt.label}</div>
                        {opt.description && (
                          <div className="text-[10px] font-normal opacity-70 truncate">{opt.description}</div>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <Check className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-cyan-400' : 'text-indigo-600'}`} />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export interface MultiSelectProps<T extends string = string> {
  value: T[];
  onChange: (value: T[]) => void;
  options: RawOption<T>[];
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  searchable?: boolean;
  className?: string;
  triggerClassName?: string;
  panelClassName?: string;
  id?: string;
  required?: boolean;
  variant?: 'light' | 'dark';
}

export function MultiSelect<T extends string = string>({
  value = [],
  onChange,
  options,
  placeholder = 'Select items...',
  label,
  disabled = false,
  searchable,
  className = '',
  triggerClassName = '',
  panelClassName = '',
  id,
  required = false,
  variant = 'light',
}: MultiSelectProps<T>) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedOptions = options.map(normalizeOption);
  const isSearchable = searchable !== undefined ? searchable : normalizedOptions.length > 7;

  const filteredOptions = normalizedOptions.filter((opt) =>
    opt.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (opt.description && opt.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && isSearchable) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
    if (!isOpen) {
      setSearchQuery('');
    }
  }, [isOpen, isSearchable]);

  const handleToggle = (itemValue: T) => {
    if (value.includes(itemValue)) {
      onChange(value.filter((v) => v !== itemValue));
    } else {
      onChange([...value, itemValue]);
    }
  };

  const handleRemove = (e: React.MouseEvent, itemValue: T) => {
    e.stopPropagation();
    onChange(value.filter((v) => v !== itemValue));
  };

  const handleSelectAll = () => {
    onChange(normalizedOptions.map((o) => o.value));
  };

  const handleClearAll = () => {
    onChange([]);
  };

  const isDark = variant === 'dark';

  const triggerBase = isDark
    ? 'bg-slate-900/90 text-slate-100 border-slate-700/80 hover:border-slate-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
    : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-indigo-400 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/10 shadow-xs';

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <div className="flex items-center justify-between mb-2">
          <label
            htmlFor={selectId}
            className={`block text-xs font-bold uppercase tracking-wider ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {label} {required && <span className="text-rose-500">*</span>}
          </label>

          {value.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="text-[11px] font-semibold text-rose-500 hover:text-rose-600 transition"
            >
              Clear all ({value.length})
            </button>
          )}
        </div>
      )}

      {/* Custom MultiSelect Trigger */}
      <div
        id={selectId}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full min-h-[42px] px-3 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-1.5 transition cursor-pointer ${triggerBase} ${
          isOpen ? (isDark ? 'border-cyan-500 ring-2 ring-cyan-500/20' : 'border-indigo-600 ring-2 ring-indigo-600/10 bg-white') : ''
        } ${triggerClassName}`}
      >
        <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
          {value.length === 0 ? (
            <span className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              {placeholder}
            </span>
          ) : (
            value.map((val) => {
              const opt = normalizedOptions.find((o) => o.value === val);
              const labelText = opt ? opt.label : val;
              return (
                <span
                  key={val}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold transition ${
                    isDark
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  }`}
                >
                  <span className="truncate max-w-[140px]">{labelText}</span>
                  <button
                    type="button"
                    onClick={(e) => handleRemove(e, val)}
                    className="p-0.5 rounded-md hover:bg-black/10 transition"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })
          )}
        </div>

        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isDark ? 'text-slate-400' : 'text-slate-400'
          } ${isOpen ? 'rotate-180 text-indigo-600' : ''}`}
        />
      </div>

      {/* Floating MultiSelect Panel */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 z-50 mt-1.5 rounded-2xl border shadow-xl overflow-hidden backdrop-blur-md animate-in fade-in-0 zoom-in-95 duration-100 ${
            isDark
              ? 'bg-slate-900/95 border-slate-700 text-slate-200 ring-1 ring-white/10'
              : 'bg-white/98 border-slate-200 text-slate-800 ring-1 ring-slate-900/5'
          } ${panelClassName}`}
        >
          {/* Search Box */}
          {isSearchable && (
            <div className={`p-2 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter options..."
                  className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none transition ${
                    isDark
                      ? 'bg-slate-800/80 border-slate-700 text-slate-100 focus:border-cyan-500'
                      : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-600 focus:bg-white'
                  }`}
                />
              </div>
            </div>
          )}

          {/* Action Header */}
          <div className={`px-3 py-1.5 flex items-center justify-between border-b text-[11px] font-semibold ${
            isDark ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'
          }`}>
            <span>{value.length} selected</span>
            <div className="space-x-3">
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-indigo-600 hover:text-indigo-700 font-bold"
              >
                Select all
              </button>
              {value.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-rose-500 hover:text-rose-600 font-bold"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Options with Checkbox */}
          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5 scrollbar-thin">
            {filteredOptions.length === 0 ? (
              <div className="py-4 px-3 text-center text-xs text-slate-400 font-medium">
                No matching options found
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = value.includes(opt.value);

                return (
                  <div
                    key={opt.value}
                    onClick={() => handleToggle(opt.value)}
                    className={`px-3 py-2 text-xs font-semibold rounded-xl flex items-center justify-between gap-2 cursor-pointer transition select-none ${
                      isSelected
                        ? isDark
                          ? 'bg-cyan-500/15 text-cyan-300'
                          : 'bg-indigo-50/80 text-indigo-700'
                        : isDark
                        ? 'text-slate-300 hover:bg-slate-800'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <div
                        className={`w-4 h-4 rounded-md border flex items-center justify-center transition shrink-0 ${
                          isSelected
                            ? isDark
                              ? 'bg-cyan-500 border-cyan-500 text-slate-950'
                              : 'bg-indigo-600 border-indigo-600 text-white'
                            : isDark
                            ? 'border-slate-700 bg-slate-800'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span className="truncate">{opt.label}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Select;
