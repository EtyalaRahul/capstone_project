import { useId } from 'react'

function Input({
  label,
  id,
  type = 'text',
  placeholder,
  value,
  onChange,
  name,
  required = false,
  ...props
}) {
  const generatedId = useId()
  const inputId = id || generatedId

  return (
    <div className="input-group">
      {label && (
        <label htmlFor={inputId} className="input-label">
          {label}
          {required && <span className="input-required" aria-hidden="true"> *</span>}
        </label>
      )}
      <input
        id={inputId}
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
        className="input"
        {...props}
      />
    </div>
  )
}

export default Input
