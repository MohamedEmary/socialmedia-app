import { describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar";
import { Button } from "./button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Input } from "./input";
import { Label } from "./label";
import { RadioGroup, RadioGroupItem } from "./radio-group";
import { Skeleton } from "./skeleton";
import { Textarea } from "./textarea";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "./toast";
import { Toaster } from "./toaster";
import { toast } from "@/hooks/use-toast";

describe("UI primitives", () => {
  it("renders Avatar, Input, Label, Skeleton, and Textarea", () => {
    render(
      <div>
        <Avatar>
          <AvatarImage src="https://example.com/a.png" alt="Avatar" />
          <AvatarFallback>AA</AvatarFallback>
        </Avatar>
        <Label htmlFor="field">Field</Label>
        <Input id="field" defaultValue="hello" />
        <Textarea aria-label="Notes" defaultValue="notes" />
        <Skeleton data-testid="skel" />
      </div>
    );

    expect(screen.getByText("AA")).toBeInTheDocument();
    expect(screen.getByLabelText("Field")).toHaveValue("hello");
    expect(screen.getByLabelText("Notes")).toHaveValue("notes");
    expect(screen.getByTestId("skel")).toBeInTheDocument();
  });

  it("renders Button variants, sizes, and asChild", () => {
    render(
      <div>
        <Button variant="destructive" size="lg">
          Delete
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href="/home">Go Home</a>
        </Button>
      </div>
    );
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go Home" })).toHaveAttribute(
      "href",
      "/home"
    );
  });

  it("renders Card subcomponents", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Title</CardTitle>
          <CardDescription>Description</CardDescription>
        </CardHeader>
        <CardContent>Body</CardContent>
        <CardFooter>Footer</CardFooter>
      </Card>
    );
    expect(screen.getByText("Title")).toBeInTheDocument();
    expect(screen.getByText("Description")).toBeInTheDocument();
    expect(screen.getByText("Body")).toBeInTheDocument();
    expect(screen.getByText("Footer")).toBeInTheDocument();
  });

  it("renders and selects RadioGroup items", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <RadioGroup defaultValue="a" onValueChange={onValueChange}>
        <RadioGroupItem value="a" aria-label="Option A" />
        <RadioGroupItem value="b" aria-label="Option B" />
      </RadioGroup>
    );
    await user.click(screen.getByRole("radio", { name: "Option B" }));
    expect(onValueChange).toHaveBeenCalledWith("b");
  });

  it("opens DropdownMenu and renders menu subcomponents", async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>Menu</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel inset>Actions</DropdownMenuLabel>
          <DropdownMenuItem inset>
            Item <DropdownMenuShortcut>⌘K</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuCheckboxItem checked>Checked</DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value="r1">
            <DropdownMenuRadioItem value="r1">Radio 1</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuSub>
            <DropdownMenuSubTrigger inset>More</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>Sub item</DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    await user.click(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByText("Actions")).toBeInTheDocument();
    expect(screen.getByText("Checked")).toBeInTheDocument();
    expect(screen.getByText("Radio 1")).toBeInTheDocument();
    expect(screen.getByText("More")).toBeInTheDocument();
  });

  it("renders Toast variants and Toaster", () => {
    render(
      <ToastProvider>
        <Toast open variant="success">
          <ToastTitle>Saved</ToastTitle>
          <ToastDescription>All good</ToastDescription>
          <ToastAction altText="Undo">Undo</ToastAction>
          <ToastClose />
        </Toast>
        <ToastViewport />
      </ToastProvider>
    );
    expect(screen.getByText("Saved")).toBeInTheDocument();
    expect(screen.getByText("All good")).toBeInTheDocument();
    expect(screen.getByText("Undo")).toBeInTheDocument();

    const { unmount } = render(<Toaster />);
    act(() => {
      toast({ title: "ToastTitle", description: "ToastBody" });
    });
    expect(screen.getByText("ToastTitle")).toBeInTheDocument();
    expect(screen.getByText("ToastBody")).toBeInTheDocument();
    unmount();
  });
});
