import { useEffect, useId, useRef, useState } from "react";
import mlService from "../../services/mlService";
import { formatNumber } from "../../lib/nutrition";
import Spinner from "../ui/Spinner";

const DEBOUNCE_MS = 250;

/** Food name input with suggestions from the food table. Free text is fine too. */
export default function FoodSearch({ value, onChange, onSelect, autoFocus }) {
  const id = useId();
  const [results, setResults] = useState(null); // null: nothing to show
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const pending = useRef({});

  const cancel = () => {
    clearTimeout(pending.current.timer);
    pending.current.controller?.abort();
    setLoading(false);
  };
  useEffect(
    () => () => {
      clearTimeout(pending.current.timer);
      pending.current.controller?.abort();
    },
    [],
  );

  const close = () => {
    cancel();
    setResults(null);
    setActive(-1);
  };

  const handleChange = (event) => {
    const text = event.target.value;
    onChange(text);
    cancel();
    setActive(-1);
    if (text.trim().length < 2) {
      setResults(null);
      return;
    }
    const controller = new AbortController();
    pending.current.controller = controller;
    pending.current.timer = setTimeout(async () => {
      setLoading(true);
      try {
        const foods = await mlService.searchFoods(text.trim(), controller.signal);
        if (!controller.signal.aborted) setResults(foods);
      } catch {
        // Suggestions are optional: the values can still be typed in.
        if (!controller.signal.aborted) setResults(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);
  };

  const select = (food) => {
    close();
    onSelect(food);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") close();
    if (!results?.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index + step + results.length) % results.length);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      select(results[active]);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={id} className="cx-label">
        Food
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={Boolean(results?.length)}
          aria-controls={`${id}-list`}
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          aria-autocomplete="list"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={close}
          required
          maxLength={255}
          autoComplete="off"
          autoFocus={autoFocus}
          dir="auto"
          placeholder="Search in English or Arabic, or type your own"
          className="cx-input !pe-10"
        />
        {loading && <Spinner className="absolute end-3 top-1/2 -mt-2 text-primary-400" />}
      </div>

      {results && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-[var(--cx-border-hover)] bg-[var(--cx-surface-elevated)] shadow-2xl">
          {results.length === 0 ? (
            <p className="cx-muted px-4 py-3 text-sm">No match. Fill in the values yourself below.</p>
          ) : (
            <ul id={`${id}-list`} role="listbox" aria-label="Foods" className="max-h-72 overflow-y-auto">
              {results.map((food, index) => (
                <li
                  key={food.food_id}
                  id={`${id}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  ref={index === active ? (node) => node?.scrollIntoView({ block: "nearest" }) : undefined}
                  onMouseDown={(event) => event.preventDefault()} // keep focus, so blur doesn't close first
                  onClick={() => select(food)}
                  className={`cursor-pointer border-b border-[var(--cx-border)] px-4 py-2.5 last:border-b-0 hover:bg-primary-500/10 ${
                    index === active ? "bg-primary-500/10" : ""
                  }`}
                >
                  <p className="text-sm font-medium">{food.food_name}</p>
                  <p className="cx-muted mt-0.5 text-xs">
                    {formatNumber(food.calories)} kcal per 100 g · {food.category}
                    {food.category === "Egyptian Dishes" && " · estimate for a typical recipe"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
