import { useState, type ComponentProps } from "react";
import { ActionIcon, TextInput } from "@mantine/core";
import { IconEye, IconEyeOff } from "@tabler/icons-react";
import { AUTH_TEXT } from "../../model/constants";
import classes from "./PasswordField.module.scss";

type Props = Omit<ComponentProps<typeof TextInput>, "type" | "rightSection"> & {
  /** `new-password` lets the browser offer a strong password and shows the length rule */
  autoComplete: "current-password" | "new-password";
};

/** A password input with a "Prikaži lozinku" toggle that keyboard users can reach. */
export function PasswordField({ autoComplete, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? IconEyeOff : IconEye;

  return (
    <TextInput
      {...props}
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      spellCheck={false}
      description={autoComplete === "new-password" ? AUTH_TEXT.passwordRule : undefined}
      rightSectionPointerEvents="all"
      rightSection={
        <ActionIcon
          variant="subtle"
          color="ink"
          aria-label={AUTH_TEXT.showPassword}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
          className={classes.toggle}
        >
          <Icon aria-hidden className={classes.icon} />
        </ActionIcon>
      }
    />
  );
}
