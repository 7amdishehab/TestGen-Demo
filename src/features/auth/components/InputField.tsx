import { Input, type InputProps } from '../../../components/ui/Input'

type InputFieldProps = InputProps

export function InputField(props: InputFieldProps) {
    return <Input {...props} />
}
