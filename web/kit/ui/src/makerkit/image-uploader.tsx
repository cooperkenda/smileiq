'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { ImageUploadIcon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useForm } from 'react-hook-form';

import { cn } from '../lib/utils';
import { Button } from '../shadcn/button';
import { ImageUploadInput, useImageUploadDropZone } from './image-upload-input';
import { Spinner } from './spinner';
import { Trans } from './trans';

/**
 * Description slot beside the image. Pass a render function to vary the copy by
 * state — e.g. "click the icon" when showing the stock placeholder vs. "click
 * the picture" once an image is uploaded.
 */
type DescriptionSlot =
  React.ReactNode | ((state: { hasImage: boolean }) => React.ReactNode);

export function ImageUploader(props: {
  value: string | null | undefined;
  onValueChange: (value: File | null) => unknown;
  children?: DescriptionSlot;
}) {
  const [image, setImage] = useState(props.value);
  const [serverValue, setServerValue] = useState(props.value);
  const [isBusy, setIsBusy] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const { isDragOver, dropZoneProps } = useImageUploadDropZone(inputRef);

  const { setValue, register } = useForm<{
    value: string | null | FileList;
  }>({
    defaultValues: {
      value: props.value,
    },
    mode: 'onChange',
    reValidateMode: 'onChange',
  });

  const control = register('value');

  // Await whatever `onValueChange` returns (it may be a promise that uploads or
  // removes the file) so we can show an in-place busy state while the network
  // request is in flight — the optimistic preview changes instantly, but on
  // slow connections the actual upload/removal can lag well behind.
  const runValueChange = useCallback(
    async (file: File | null) => {
      try {
        setIsBusy(true);
        await props.onValueChange(file);
      } catch {
        // The caller surfaces upload/removal failures (e.g. via a toast); we
        // just revert the optimistic preview to the last saved image.
        setImage(props.value);
      } finally {
        setIsBusy(false);
      }
    },
    [props],
  );

  const onClear = useCallback(() => {
    setValue('value', null);
    setImage('');
    void runValueChange(null);
  }, [runValueChange, setValue]);

  const onValueChange = useCallback(
    ({ image, file }: { image: string; file: File }) => {
      if (objectUrlRef.current && objectUrlRef.current !== image) {
        URL.revokeObjectURL(objectUrlRef.current);
      }

      objectUrlRef.current = image;
      setImage(image);
      void runValueChange(file);
    },
    [runValueChange],
  );

  // Adopt the server value only when it actually changes, so the optimistic
  // object URL preview survives re-renders while the upload is in flight.
  if (props.value !== serverValue) {
    setServerValue(props.value);
    setImage(props.value);
  }

  // Revoke the local object URL once the preview no longer displays it
  // (upload succeeded, errored, or was cleared), and on unmount.
  useEffect(() => {
    if (objectUrlRef.current && image !== objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, [image]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const hasImage = Boolean(image);

  const description =
    typeof props.children === 'function'
      ? props.children({ hasImage })
      : props.children;

  return (
    <div className={'flex items-center space-x-4'}>
      <label
        {...dropZoneProps}
        className={cn(
          'group/label animate-in fade-in zoom-in-50 bg-muted border-border hover:border-primary relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border',
          isBusy ? 'pointer-events-none cursor-default' : 'cursor-pointer',
          isDragOver && 'border-primary bg-primary/5 ring-primary/30 ring-2',
        )}
      >
        {hasImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            decoding="async"
            className={cn(
              'h-20 w-20 rounded-full object-cover transition-opacity group-hover/label:opacity-80',
              isBusy ? 'opacity-50' : '',
            )}
            src={image ?? ''}
            alt={''}
          />
        ) : (
          <HugeiconsIcon
            icon={ImageUploadIcon}
            className={cn('text-primary h-8 w-8', isBusy ? 'opacity-50' : '')}
          />
        )}

        {isBusy ? (
          <span
            className={
              'absolute inset-0 flex items-center justify-center rounded-full'
            }
          >
            <Spinner className={'text-primary size-6'} />
          </span>
        ) : null}

        <ImageUploadInput
          {...control}
          ref={(input: HTMLInputElement) => {
            inputRef.current = input;
            control.ref(input);
          }}
          accept={'image/*'}
          className={'absolute h-full w-full'}
          visible={false}
          multiple={false}
          disabled={isBusy}
          onValueChange={onValueChange}
        />
      </label>

      <div className={'flex min-w-0 flex-col space-y-2'}>
        {description}

        {hasImage ? (
          <div>
            <Button
              onClick={onClear}
              disabled={isBusy}
              size={'sm'}
              variant={'ghost'}
            >
              <Trans i18nKey={'common:clear'} />
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
