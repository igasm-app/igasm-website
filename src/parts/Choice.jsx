/** A few plain words, one of them lit from below: the app's one mark of a choice. Real radio buttons underneath. */
export default function Choice({ legend, name, options, value, onPick, thread, lift = 0, className = "" }) {
  return (
    <fieldset className={`choice ${className}`} data-thread={thread} data-on={value || undefined} data-lift={lift}>
      <legend className="sr">{legend}</legend>
      {options.map(([key, word]) => (
        <label key={key} className={value === key ? "on" : undefined}>
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onPick(key)} />
          <span data-word={key}>{word}</span>
        </label>
      ))}
    </fieldset>
  );
}
