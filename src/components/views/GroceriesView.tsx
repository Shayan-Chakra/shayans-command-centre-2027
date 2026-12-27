import React, { useState } from 'react';
import { GroceryCategory, PlannerData } from '../../types/planner';
import { addDays, formatWeekRange, getMondayOfWeek } from '../../utils/dates';
import { t } from '../../utils/i18n';
import { IconCheck, IconChevronLeft, IconChevronRight } from '../Icons';

const GROCERY_CATS: GroceryCategory[] = ['Produce', 'Dairy', 'Pantry', 'Other'];
const GROCERY_COLORS: Record<GroceryCategory, string> = {
  Produce: 'var(--fitness)',
  Dairy: 'var(--personal)',
  Pantry: 'var(--work)',
  Other: 'var(--self)',
};

interface GroceriesViewProps {
  data: PlannerData;
  selectedDate: string;
  onAddGrocery: (name: string, qty: string, cat: GroceryCategory) => void;
  onToggleGrocery: (id: string) => void;
  onUpdateGroceryQty: (id: string, qty: string) => void;
  onClearCheckedGroceries: () => void;
  onUpdateMeal: (weekMon: string, key: string, value: string) => void;
}

export const GroceriesView: React.FC<GroceriesViewProps> = ({
  data,
  selectedDate,
  onAddGrocery,
  onToggleGrocery,
  onUpdateGroceryQty,
  onClearCheckedGroceries,
  onUpdateMeal,
}) => {
  const lang = data.settings.lang;
  const tr = t(lang);

  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemCat, setItemCat] = useState<GroceryCategory>('Produce');
  const [mealWeek, setMealWeek] = useState<string>(getMondayOfWeek(selectedDate));

  const doneCount = data.groceries.filter((g) => g.done).length;
  const totalCount = data.groceries.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const nm = itemName.trim();
    if (!nm) return;
    onAddGrocery(nm, itemQty.trim() || '1', itemCat);
    setItemName('');
    setItemQty('');
  };

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekMeals = data.meals[mealWeek] ?? {};

  return (
    <div>
      <div className="row-hd">
        <div>
          <h1>{tr.tabs.groceries}</h1>
          <div className="muted" style={{ marginTop: 4 }}>
            {tr.groceriesSubtitle(doneCount, totalCount)}
          </div>
        </div>
      </div>

      {/* Grocery list */}
      <section className="card">
        <div className="card-hd">
          <h2>{tr.groceryList}</h2>
          <button
            type="button"
            className="btn sm"
            onClick={onClearCheckedGroceries}
          >
            {tr.clearChecked}
          </button>
        </div>

        <form className="inline-form" style={{ marginBottom: 14 }} onSubmit={handleAdd}>
          <input
            type="text"
            className="fi grow"
            placeholder={tr.addItemPlaceholder}
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
          />
          <input
            type="text"
            className="fi"
            style={{ width: 96 }}
            placeholder={tr.qty}
            value={itemQty}
            onChange={(e) => setItemQty(e.target.value)}
          />
          <select
            className="fi"
            aria-label="Grocery category"
            value={itemCat}
            onChange={(e) => setItemCat(e.target.value as GroceryCategory)}
          >
            {GROCERY_CATS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button type="submit" className="btn p">
            {tr.addBtn}
          </button>
        </form>

        <div className="pr">
          <i style={{ width: `${pct}%`, background: 'var(--fitness)' }} />
        </div>

        <div className="gro">
          {GROCERY_CATS.map((cat) => {
            const items = data.groceries
              .filter((g) => g.cat === cat)
              .sort((a, b) => Number(a.done) - Number(b.done));
            const color = GROCERY_COLORS[cat];
            return (
              <div key={cat}>
                <div style={{ marginBottom: 8 }}>
                  <span
                    className="cat-pill"
                    style={{ background: 'var(--soft)', color: 'var(--muted)' }}
                  >
                    {cat} · {items.length}
                  </span>
                </div>
                <div className="list">
                  {items.length === 0 ? (
                    <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                      {tr.nothingHere}
                    </div>
                  ) : (
                    items.map((it) => (
                      <div key={it.id} className={`li${it.done ? ' done' : ''}`}>
                        <button
                          type="button"
                          className={`chk${it.done ? ' on' : ''}`}
                          style={{
                            background: it.done ? color : 'transparent',
                            borderColor: it.done ? 'transparent' : color,
                          }}
                          aria-label={`Toggle ${it.name}`}
                          onClick={() => onToggleGrocery(it.id)}
                        >
                          {it.done && <IconCheck />}
                        </button>
                        <span className="tx">{it.name}</span>
                        <input
                          type="text"
                          className="qty-in"
                          aria-label={`Quantity of ${it.name}`}
                          value={it.qty}
                          onChange={(e) => onUpdateGroceryQty(it.id, e.target.value)}
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Meal plan */}
      <section className="card mt">
        <div className="card-hd">
          <h2>{tr.mealPlan}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="ibtn"
              aria-label="Previous week"
              onClick={() => setMealWeek((w) => addDays(w, -7))}
            >
              <IconChevronLeft />
            </button>
            <span style={{ fontWeight: 500, fontSize: 13.5 }}>
              {formatWeekRange(mealWeek, lang)}
            </span>
            <button
              type="button"
              className="ibtn"
              aria-label="Next week"
              onClick={() => setMealWeek((w) => addDays(w, 7))}
            >
              <IconChevronRight />
            </button>
          </div>
        </div>

        <div className="meal">
          <span />
          <span className="lab">{tr.breakfast}</span>
          <span className="lab">{tr.lunch}</span>
          <span className="lab">{tr.dinner}</span>

          {dayNames.map((dayLabel, rowIdx) => (
            <React.Fragment key={dayLabel}>
              <span style={{ fontFamily: 'var(--serif)', fontSize: 15.5 }}>{dayLabel}</span>
              {[0, 1, 2].map((colIdx) => {
                const cellKey = `${rowIdx}-${colIdx}`;
                return (
                  <textarea
                    key={cellKey}
                    rows={1}
                    aria-label={`${dayLabel} ${colIdx === 0 ? 'Breakfast' : colIdx === 1 ? 'Lunch' : 'Dinner'}`}
                    value={weekMeals[cellKey] ?? ''}
                    onChange={(e) => onUpdateMeal(mealWeek, cellKey, e.target.value)}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </section>
    </div>
  );
};
