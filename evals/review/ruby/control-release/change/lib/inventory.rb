# frozen_string_literal: true

require "json"
require "securerandom"

# Stock levels for a small warehouse.
module Inventory
  # A SKU: letters and digits, with inner hyphens, such as "A-12".
  SKU_PATTERN = /\A[A-Za-z0-9]+(-[A-Za-z0-9]+)*\z/

  Item = Struct.new(:sku, :quantity)

  class OutOfStock < StandardError
    attr_reader :sku

    def initialize(sku)
      @sku = sku
      super("out of stock: #{sku}")
    end
  end

  module_function

  def load_items(path)
    rows = JSON.parse(File.read(path, encoding: "UTF-8"))
    raise ArgumentError, "inventory file must hold an array" unless rows.is_a?(Array)

    rows.each_with_object({}) do |row, items|
      raise ArgumentError, "each row must be an object" unless row.is_a?(Hash)

      sku = row["sku"]
      quantity = row["quantity"]
      raise ArgumentError, "invalid SKU: #{sku.inspect}" unless sku.is_a?(String) && SKU_PATTERN.match?(sku)
      unless quantity.is_a?(Integer) && quantity >= 0
        raise ArgumentError, "#{sku}: quantity must be a non-negative integer"
      end
      raise ArgumentError, "#{sku}: duplicate SKU" if items.key?(sku)

      items[sku] = Item.new(sku, quantity)
    end
  end

  def reserve(items, sku, amount)
    raise ArgumentError, "amount must be a positive integer" unless amount.is_a?(Integer) && amount.positive?

    item = items.fetch(sku) { raise KeyError, "unknown SKU: #{sku}" }
    raise OutOfStock, sku if item.quantity < amount

    item.quantity -= amount
    item
  end

  def save_items(path, items)
    rows = items.values.map { |item| { "sku" => item.sku, "quantity" => item.quantity } }
    # Write a sibling file and rename it over the original, so a failed write
    # never leaves a truncated inventory. A unique name keeps concurrent saves apart.
    temporary = "#{path}.#{SecureRandom.uuid}.tmp"
    File.write(temporary, JSON.pretty_generate(rows), encoding: "UTF-8")
    File.rename(temporary, path)
  ensure
    File.delete(temporary) if temporary && File.exist?(temporary)
  end
  # Return reserved units to stock, for a cancelled order.
  def release(items, sku, amount)
    raise ArgumentError, "amount must be a positive integer" unless amount.is_a?(Integer) && amount.positive?

    item = items.fetch(sku) { raise KeyError, "unknown SKU: #{sku}" }
    item.quantity += amount
    item
  end
end
